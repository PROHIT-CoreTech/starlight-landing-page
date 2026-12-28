import { createUserClient, ensureSupabase, supabasePublic } from "../config/supabase.js";

export async function login(req, res) {
  if (!ensureSupabase(res)) return;

  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const { data, error } = await supabasePublic.auth.signInWithPassword({ email, password });
  if (error || !data?.session || !data?.user) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  const userClient = createUserClient(data.session.access_token);
  const { data: adminRow, error: adminError } = await userClient
    .from("admin_users")
    .select("user_id, email")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (adminError) {
    return res.status(500).json({ error: "Failed to verify admin privileges." });
  }

  if (!adminRow) {
    return res.status(403).json({ error: "This account does not have admin access." });
  }

  return res.json({
    token: data.session.access_token,
    expiresAt: data.session.expires_at,
    user: {
      id: adminRow.user_id,
      email: adminRow.email,
    },
  });
}

export async function me(req, res) {
  return res.json({ user: req.admin });
}

export async function logout(req, res) {
  if (req.supabase) {
    await req.supabase.auth.signOut().catch(() => {});
  }
  return res.json({ ok: true });
}
