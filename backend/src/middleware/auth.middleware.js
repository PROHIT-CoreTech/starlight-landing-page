import { createUserClient, ensureSupabase, supabasePublic } from "../config/supabase.js";

export async function requireAdmin(req, res, next) {
  if (!ensureSupabase(res)) return;

  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing Authorization Bearer token." });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: "Empty Authorization token." });
  }

  try {
    const { data: userData, error: userError } = await supabasePublic.auth.getUser(token);
    if (userError || !userData?.user) {
      return res.status(401).json({ error: "Invalid or expired session token." });
    }

    const userClient = createUserClient(token);
    const { data: adminRow, error: adminError } = await userClient
      .from("admin_users")
      .select("user_id, email")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (adminError) {
      return res.status(500).json({ error: "Failed to verify admin access." });
    }

    if (!adminRow) {
      return res.status(403).json({ error: "User is not authorized as an admin." });
    }

    req.supabase = userClient;
    req.admin = { id: adminRow.user_id, email: adminRow.email };
    return next();
  } catch (_err) {
    return res.status(401).json({ error: "Authentication check failed." });
  }
}
