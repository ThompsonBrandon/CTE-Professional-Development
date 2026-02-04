import { NextResponse } from "next/server";
import { supabaseServer } from "../../../../lib/supabaseServer";
import { requireUser } from "../../../../lib/userAuth";

export const runtime = "nodejs";

type CreateToolkitRequest = {
  pathway_id: string;
  title: string;
  content: string;
};

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const body = (await request.json()) as CreateToolkitRequest;
  if (!body.title?.trim() || !body.content?.trim()) {
    return NextResponse.json({ error: "Title and content required" }, { status: 400 });
  }

  const { error } = await supabaseServer.from("toolkits").insert({
    user_id: auth.user.id,
    pathway_id: body.pathway_id,
    title: body.title,
    content: body.content
  });

  if (error) {
    console.error("Create toolkit failed", error);
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
