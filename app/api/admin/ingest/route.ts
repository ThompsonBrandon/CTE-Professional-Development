import { NextResponse } from "next/server";
import OpenAI from "openai";
import { requireAdmin } from "../../../../lib/adminAuth";
import { supabaseServer } from "../../../../lib/supabaseServer";

export const runtime = "nodejs";

type IngestDoc = {
  content: string;
  metadata: Record<string, unknown>;
};

type IngestRequest = {
  docs: IngestDoc[];
  lineNumbers?: number[];
  dryRun?: boolean;
};

const isDemoMode = process.env.DEMO_MODE === "true";

const createOpenAI = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
};
const MAX_DOCS = 200;
const MAX_CONTENT_CHARS = 8000;
const EMBED_BATCH_SIZE = 25;

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const body = (await request.json()) as IngestRequest;

  if (!body.docs?.length) {
    return NextResponse.json({ error: "No documents provided" }, { status: 400 });
  }
  if (body.lineNumbers && body.lineNumbers.length !== body.docs.length) {
    return NextResponse.json({ error: "lineNumbers length mismatch" }, { status: 400 });
  }
  if (body.docs.length > MAX_DOCS) {
    return NextResponse.json(
      { error: `Too many documents. Max ${MAX_DOCS} per request.` },
      { status: 413 }
    );
  }

  const oversized = body.docs.find((doc) => doc.content.length > MAX_CONTENT_CHARS);
  if (oversized) {
    return NextResponse.json(
      {
        error: `Document too large. Max ${MAX_CONTENT_CHARS} characters per document.`
      },
      { status: 413 }
    );
  }

  if (body.dryRun) {
    return NextResponse.json({ validated: body.docs.length });
  }

  if (isDemoMode || !process.env.OPENAI_API_KEY) {
    return NextResponse.json({
      inserted: 0,
      failed: 0,
      failures: [],
      demo: true
    });
  }

  const openai = createOpenAI();
  if (!openai) {
    return NextResponse.json({ error: "Missing OPENAI_API_KEY" }, { status: 500 });
  }

  let inserted = 0;
  let failed = 0;
  const failures: Array<{ index: number; line: number; error: string }> = [];
  const model = process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small";

  for (let i = 0; i < body.docs.length; i += EMBED_BATCH_SIZE) {
    const batch = body.docs.slice(i, i + EMBED_BATCH_SIZE);
    const inputs = batch.map((doc) => doc.content.slice(0, 3000));

    try {
      const embeddingResponse = await openai.embeddings.create({
        model,
        input: inputs
      });

      const rows = batch.map((doc, index) => ({
        content: doc.content,
        metadata: doc.metadata,
        embedding: embeddingResponse.data[index].embedding
      }));

      const { error } = await supabaseServer.from("documents").insert(rows);
      if (error) {
        console.error("Admin ingest failed", error);
        failed += rows.length;
        batch.forEach((_, offset) => {
          const index = i + offset;
          const line = body.lineNumbers?.[index] ?? index + 1;
          failures.push({ index, line, error: "Insert failed" });
        });
      } else {
        inserted += rows.length;
      }
    } catch (error) {
      console.error("Embedding batch failed", error);
      failed += batch.length;
      batch.forEach((_, offset) => {
        const index = i + offset;
        const line = body.lineNumbers?.[index] ?? index + 1;
        failures.push({ index, line, error: "Embedding failed" });
      });
    }
  }

  return NextResponse.json({ inserted, failed, failures });
}
