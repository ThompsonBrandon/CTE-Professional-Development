import { NextResponse } from "next/server";
import { supabaseServer } from "../../../../lib/supabaseServer";
import { requireUser } from "../../../../lib/userAuth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const { data, error } = await supabaseServer
    .from("toolkits")
    .select("id, pathway_id, title, content, created_at")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("List toolkits failed", error);
    return NextResponse.json({ error: "List failed" }, { status: 500 });
  }

  return NextResponse.json({ toolkits: data ?? [] });
}
