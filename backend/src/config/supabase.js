import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";

export function isSupabaseConfigured() {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

const clientOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
};

export const supabasePublic = isSupabaseConfigured()
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, clientOptions)
  : null;

// Per-request client scoped to the caller's Supabase Auth JWT so Postgres RLS enforces access.
export function createUserClient(accessToken) {
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    ...clientOptions,
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

export function ensureSupabase(res) {
  if (!isSupabaseConfigured()) {
    res.status(503).json({
      error: "Supabase is not configured. Add SUPABASE_URL and SUPABASE_ANON_KEY to backend/.env.",
    });
    return false;
  }
  return true;
}
