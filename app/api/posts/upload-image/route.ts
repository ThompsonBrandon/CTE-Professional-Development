import { NextResponse } from "next/server";
import OpenAI from "openai";
import { supabaseServer } from "../../../../lib/supabaseServer";
import { requireUser } from "../../../../lib/userAuth";

export const runtime = "nodejs";

const isDemoMode = process.env.DEMO_MODE === "true";

const createOpenAI = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
};
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const toDataUrl = async (file: File) => {
  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");
  const mime = file.type || "image/png";
  return `data:${mime};base64,${base64}`;
};

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const openai = isDemoMode ? null : createOpenAI();
  if (!isDemoMode && !openai) {
    return NextResponse.json({ error: "Missing OPENAI_API_KEY" }, { status: 500 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "File too large. Max 5MB." }, { status: 413 });
  }

  const dataUrl = await toDataUrl(file);
  if (openai) {
    const moderation = await openai.moderations.create({
      model: "omni-moderation-latest",
      input: [{ type: "image_url", image_url: { url: dataUrl } }]
    });

    if (moderation.results[0]?.flagged) {
      return NextResponse.json({ error: "Image failed content moderation." }, { status: 400 });
    }
  }

  const fileExt = file.name.split(".").pop() ?? "jpg";
  const filePath = `posts/${auth.user.id}/${Date.now()}.${fileExt}`;
  const { error } = await supabaseServer.storage
    .from("post-images")
    .upload(filePath, file, { upsert: true });

  if (error) {
    console.error("Image upload failed", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }

  const { data } = supabaseServer.storage.from("post-images").getPublicUrl(filePath);

  return NextResponse.json({ image_url: data.publicUrl ?? null, image_path: filePath });
}
