import { NextResponse } from "next/server";
import { supabaseServer } from "../../../../lib/supabaseServer";
import { requireUser } from "../../../../lib/userAuth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const body = (await request.json()) as { post_ids?: string[] };
  if (!body.post_ids?.length) {
    return NextResponse.json({ error: "post_ids required" }, { status: 400 });
  }

  const { data, error } = await supabaseServer
    .from("comments")
    .select("id, post_id, author_id, author_name, body, created_at")
    .in("post_id", body.post_ids)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("List comments failed", error);
    return NextResponse.json({ error: "List failed" }, { status: 500 });
  }

  return NextResponse.json({ comments: data ?? [] });
}
