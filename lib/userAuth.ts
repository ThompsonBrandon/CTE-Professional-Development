import { supabaseServer } from "./supabaseServer";

export async function requireUser(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  if (!token) {
    return { ok: false, error: "Missing access token" } as const;
  }

  const { data, error } = await supabaseServer.auth.getUser(token);
  if (error || !data.user) {
    return { ok: false, error: "Invalid session" } as const;
  }

  return { ok: true, user: data.user } as const;
}
