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

type CreatePostRequest = {
  body: string;
  pathway_id: string;
  secondary_pathway_id?: string | null;
  category: string;
  image_url?: string | null;
  image_path?: string | null;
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

  const body = (await request.json()) as CreatePostRequest;
  if (!body.body?.trim()) {
    return NextResponse.json({ error: "Post body required" }, { status: 400 });
  }

  if (openai) {
    const moderation = await openai.moderations.create({
      model: "omni-moderation-latest",
      input: [{ type: "text", text: body.body }]
    });

    if (moderation.results[0]?.flagged) {
      return NextResponse.json({ error: "Post failed content moderation." }, { status: 400 });
    }
  }

  const { error } = await supabaseServer.from("posts").insert({
    body: body.body,
    pathway_id: body.pathway_id,
    secondary_pathway_id: body.secondary_pathway_id ?? null,
    category: body.category,
    image_url: body.image_url ?? null,
    image_path: body.image_path ?? null,
    author_id: auth.user.id,
    author_name: auth.user.user_metadata?.full_name ?? auth.user.email ?? "Teacher"
  });

  if (error) {
    console.error("Create post failed", error);
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
