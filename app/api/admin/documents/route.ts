import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/adminAuth";
import { supabaseServer } from "../../../../lib/supabaseServer";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const { data, error } = await supabaseServer
    .from("documents")
    .select("id, content, metadata")
    .limit(200);

  if (error) {
    console.error("Fetch documents failed", error);
    return NextResponse.json({ error: "Failed to fetch documents" }, { status: 500 });
  }

  return NextResponse.json({ documents: data ?? [] });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const body = (await request.json()) as { id?: string };
  if (!body.id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const { error } = await supabaseServer.from("documents").delete().eq("id", body.id);
  if (error) {
    console.error("Delete document failed", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }

  return NextResponse.json({ deleted: body.id });
}
