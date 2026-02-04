import { supabaseServer } from "./supabaseServer";

const normalizeEmails = (value: string | undefined) => {
  if (!value) return [];
  return value
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
};

export async function requireAdmin(request: Request) {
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

  const adminEmails = normalizeEmails(process.env.ADMIN_EMAILS);
  if (adminEmails.length === 0) {
    return { ok: false, error: "ADMIN_EMAILS not configured" } as const;
  }

  const email = data.user.email?.toLowerCase();
  if (!email || !adminEmails.includes(email)) {
    return { ok: false, error: "Unauthorized" } as const;
  }

  return { ok: true, email } as const;
}
