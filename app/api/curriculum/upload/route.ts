import { NextResponse } from "next/server";
import OpenAI from "openai";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import { supabaseServer } from "../../../../lib/supabaseServer";
import { requireUser } from "../../../../lib/userAuth";
import { mapCEWTags } from "../../../../lib/standards/pa_cew";

export const runtime = "nodejs";

const isDemoMode = process.env.DEMO_MODE === "true";

const createOpenAI = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
};
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const CHUNK_SIZE = 1200;
const EMBED_BATCH_SIZE = 25;

const chunkText = (text: string) => {
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    chunks.push(text.slice(start, start + CHUNK_SIZE));
    start += CHUNK_SIZE;
  }
  return chunks;
};

const extractText = async (file: File) => {
  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = file.type;

  if (mime === "application/pdf") {
    const parsed = await pdfParse(buffer);
    return parsed.text;
  }

  if (
    mime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    file.name.endsWith(".docx")
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  // Fallback to plain text
  return buffer.toString("utf8");
};

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get("file");
  const pathwayId = form.get("pathway_id")?.toString() ?? "it";

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "File too large. Max 5MB." },
      { status: 413 }
    );
  }

  const text = await extractText(file);
  if (!text.trim()) {
    return NextResponse.json({ error: "No text extracted from file." }, { status: 400 });
  }

  const cewTags = mapCEWTags(text);
  const chunks = chunkText(text);
  const model = process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small";
  const openai = isDemoMode ? null : createOpenAI();

  if (!isDemoMode && !openai) {
    return NextResponse.json({ error: "Missing OPENAI_API_KEY" }, { status: 500 });
  }

  let inserted = 0;
  for (let i = 0; i < chunks.length; i += EMBED_BATCH_SIZE) {
    const batch = chunks.slice(i, i + EMBED_BATCH_SIZE);
    const embeddingResponse = openai
      ? await openai.embeddings.create({
          model,
          input: batch
        })
      : null;

    const rows = batch.map((content, index) => ({
      content,
      metadata: {
        type: "curriculum",
        pathway_id: pathwayId,
        source: file.name,
        user_id: auth.user.id,
        cew_tags: cewTags
      },
      embedding: embeddingResponse ? embeddingResponse.data[index].embedding : null
    }));

    const { error } = await supabaseServer.from("documents").insert(rows);
    if (error) {
      console.error("Curriculum ingest failed", error);
      return NextResponse.json({ error: "Insert failed" }, { status: 500 });
    }

    inserted += rows.length;
  }

  const { error: summaryError } = await supabaseServer
    .from("curriculum_uploads")
    .upsert(
      {
        user_id: auth.user.id,
        pathway_id: pathwayId,
        source: file.name,
        chunk_count: chunks.length,
        cew_tags: cewTags,
        updated_at: new Date().toISOString()
      },
      { onConflict: "user_id,pathway_id,source" }
    );

  if (summaryError) {
    console.error("Curriculum summary upsert failed", summaryError);
  }

  return NextResponse.json({ inserted, chunks: chunks.length });
}
