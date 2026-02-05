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

type CreateCommentRequest = {
  post_id: string;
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

  const body = (await request.json()) as CreateCommentRequest;
  if (!body.post_id || !body.body?.trim()) {
    return NextResponse.json({ error: "post_id and body required" }, { status: 400 });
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

  const { error } = await supabaseServer.from("comments").insert({
    post_id: body.post_id,
    body: body.body,
    author_id: auth.user.id,
    author_name: auth.user.user_metadata?.full_name ?? auth.user.email ?? "Teacher"
  });

  if (error) {
    console.error("Create comment failed", error);
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
