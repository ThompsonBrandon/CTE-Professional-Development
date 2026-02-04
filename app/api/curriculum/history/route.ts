import { NextResponse } from "next/server";
import { supabaseServer } from "../../../../lib/supabaseServer";
import { requireUser } from "../../../../lib/userAuth";

export const runtime = "nodejs";

type SummaryRow = {
  source: string;
  pathway_id: string;
  chunk_count: number;
  last_uploaded: string | null;
  cew_tags: Array<{ code: string; label: string }> | null;
};

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const { data, error } = await supabaseServer
    .from("curriculum_uploads")
    .select("source, pathway_id, chunk_count, updated_at, cew_tags")
    .eq("user_id", auth.user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("History fetch failed", error);
    return NextResponse.json({ error: "Failed to fetch history" }, { status: 500 });
  }

  const uploads = (data ?? []).map((row) => ({
    source: row.source,
    pathway_id: row.pathway_id,
    chunk_count: row.chunk_count,
    last_uploaded: row.updated_at ?? null,
    cew_tags: row.cew_tags ?? null
  })) as SummaryRow[];

  return NextResponse.json({ uploads });
}

export async function DELETE(request: Request) {
  const auth = await requireUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const body = (await request.json()) as { source?: string; pathway_id?: string };
  if (!body.source || !body.pathway_id) {
    return NextResponse.json({ error: "Missing source or pathway_id" }, { status: 400 });
  }

  const { error } = await supabaseServer
    .from("documents")
    .delete()
    .filter("metadata->>type", "eq", "curriculum")
    .filter("metadata->>user_id", "eq", auth.user.id)
    .filter("metadata->>source", "eq", body.source)
    .filter("metadata->>pathway_id", "eq", body.pathway_id);

  if (error) {
    console.error("Delete upload failed", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }

  const { error: summaryError } = await supabaseServer
    .from("curriculum_uploads")
    .delete()
    .eq("user_id", auth.user.id)
    .eq("source", body.source)
    .eq("pathway_id", body.pathway_id);

  if (summaryError) {
    console.error("Summary delete failed", summaryError);
  }

  return NextResponse.json({ deleted: true });
}
