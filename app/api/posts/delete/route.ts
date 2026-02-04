import { NextResponse } from "next/server";
import { supabaseServer } from "../../../../lib/supabaseServer";
import { requireUser } from "../../../../lib/userAuth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const body = (await request.json()) as { id?: string };
  if (!body.id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const { data: post, error: fetchError } = await supabaseServer
    .from("posts")
    .select("id, author_id, image_path")
    .eq("id", body.id)
    .single();

  if (fetchError || !post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  if (post.author_id !== auth.user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (post.image_path) {
    const { error: storageError } = await supabaseServer.storage
      .from("post-images")
      .remove([post.image_path]);
    if (storageError) {
      console.error("Image delete failed", storageError);
    }
  }

  const { error } = await supabaseServer.from("posts").delete().eq("id", post.id);
  if (error) {
    console.error("Delete post failed", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
