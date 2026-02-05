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

type EditCommentRequest = {
  id: string;
  body: string;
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

  const body = (await request.json()) as EditCommentRequest;
  if (!body.id || !body.body?.trim()) {
    return NextResponse.json({ error: "Comment id and body required" }, { status: 400 });
  }

  const { data: comment, error: fetchError } = await supabaseServer
    .from("comments")
    .select("id, author_id")
    .eq("id", body.id)
    .single();

  if (fetchError || !comment) {
    return NextResponse.json({ error: "Comment not found" }, { status: 404 });
  }

  if (comment.author_id !== auth.user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (openai) {
    const moderation = await openai.moderations.create({
      model: "omni-moderation-latest",
      input: [{ type: "text", text: body.body }]
    });

    if (moderation.results[0]?.flagged) {
      return NextResponse.json({ error: "Comment failed content moderation." }, { status: 400 });
    }
  }

  const { error } = await supabaseServer
    .from("comments")
    .update({ body: body.body })
    .eq("id", body.id);

  if (error) {
    console.error("Edit comment failed", error);
    return NextResponse.json({ error: "Edit failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
