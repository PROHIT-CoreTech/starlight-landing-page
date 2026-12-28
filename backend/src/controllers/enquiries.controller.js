import { ensureSupabase, supabasePublic } from "../config/supabase.js";
import { parseText } from "../utils/validators.js";

const VALID_QUANTITIES = new Set(["1-20", "20-100", "100+"]);
const VALID_STATUSES = new Set(["NEW", "CONTACTED", "QUOTED", "CLOSED"]);

export async function submitEnquiry(req, res) {
  if (!ensureSupabase(res)) return;

  const industryRes = parseText(req.body?.industry, { label: "Industry", min: 2, max: 100, required: true });
  if (industryRes.error) return res.status(400).json({ error: industryRes.error });

  const signQuantity = String(req.body?.sign_quantity || req.body?.signQuantity || "20-100").trim();
  if (!VALID_QUANTITIES.has(signQuantity)) {
    return res.status(400).json({ error: "Invalid sign quantity." });
  }

  const nameRes = parseText(req.body?.name, { label: "Name", min: 2, max: 100, required: true });
  if (nameRes.error) return res.status(400).json({ error: nameRes.error });
  if (!/^[a-zA-Z\s'.-]+$/.test(nameRes.value)) {
    return res.status(400).json({ error: "Name should contain only letters and basic punctuation." });
  }

  const phoneRes = parseText(req.body?.phone, { label: "Phone number", min: 10, max: 25, required: true });
  if (phoneRes.error) return res.status(400).json({ error: phoneRes.error });
  if (!/^[+\d\s()-]+$/.test(phoneRes.value)) {
    return res.status(400).json({ error: "Phone number can only include digits, +, spaces, hyphens, or brackets." });
  }
  const digits = phoneRes.value.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    return res.status(400).json({ error: "Please enter a valid phone number (10 to 15 digits)." });
  }

  const emailRes = parseText(req.body?.email, { label: "Email address", min: 5, max: 160, required: true });
  if (emailRes.error) return res.status(400).json({ error: emailRes.error });
  const email = emailRes.value.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }

  const cityRes = parseText(req.body?.city, { label: "City", min: 2, max: 100, required: true });
  if (cityRes.error) return res.status(400).json({ error: cityRes.error });

  const briefRes = parseText(req.body?.brief, { label: "Project brief", max: 1000 });
  if (briefRes.error) return res.status(400).json({ error: briefRes.error });

  if (req.body?.consent !== true && req.body?.consent !== "true") {
    return res.status(400).json({ error: "Please agree to the Privacy Policy before submitting." });
  }

  // Insert without .select() so anon callers satisfy RLS insert-only policy
  const { error } = await supabasePublic.from("enquiries").insert([
    {
      industry: industryRes.value,
      sign_quantity: signQuantity,
      name: nameRes.value,
      phone: phoneRes.value,
      email,
      city: cityRes.value,
      brief: briefRes.value,
      status: "NEW",
    },
  ]);

  if (error) {
    return res.status(500).json({ error: "Failed to save enquiry." });
  }
  return res.status(201).json({ ok: true });
}

export async function listEnquiries(req, res) {
  if (!ensureSupabase(res)) return;

  const status = req.query.status ? String(req.query.status).toUpperCase() : null;
  let query = req.supabase
    .from("enquiries")
    .select("*")
    .order("created_at", { ascending: false });

  if (status && VALID_STATUSES.has(status)) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) {
    return res.status(500).json({ error: error.message });
  }
  return res.json({ enquiries: data || [] });
}

export async function updateEnquiryStatus(req, res) {
  if (!ensureSupabase(res)) return;

  const { id } = req.params;
  const status = String(req.body?.status || "").toUpperCase();
  if (!VALID_STATUSES.has(status)) {
    return res.status(400).json({ error: "Status must be NEW, CONTACTED, QUOTED, or CLOSED." });
  }

  const { data, error } = await req.supabase
    .from("enquiries")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return res.status(error.code === "PGRST116" ? 404 : 500).json({ error: error.message });
  }
  return res.json({ enquiry: data });
}
