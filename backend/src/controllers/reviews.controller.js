import { ensureSupabase, supabasePublic } from "../config/supabase.js";
import { deleteFromSupabaseStorage, uploadToSupabaseStorage } from "../middleware/upload.middleware.js";
import { isSafeImageUrl, parseRating, parseSortOrder, parseText } from "../utils/validators.js";

const VALID_TYPES = new Set(["WORDMARK", "TESTIMONIAL"]);

export async function listReviews(req, res) {
  if (!ensureSupabase(res)) return;

  const type = req.query.type ? String(req.query.type).toUpperCase() : null;

  let query = supabasePublic
    .from("reviews")
    .select("*")
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (type && VALID_TYPES.has(type)) {
    query = query.eq("type", type);
  }

  const { data, error } = await query;
  if (error) {
    return res.status(500).json({ error: error.message });
  }
  return res.json({ reviews: data || [] });
}

export async function listReviewsAdmin(req, res) {
  if (!ensureSupabase(res)) return;

  const { data, error } = await req.supabase
    .from("reviews")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  return res.json({ reviews: data || [] });
}

export async function createReview(req, res) {
  if (!ensureSupabase(res)) return;

  try {
    const type = String(req.body?.type || "TESTIMONIAL").toUpperCase();
    if (!VALID_TYPES.has(type)) {
      return res.status(400).json({ error: "Type must be WORDMARK or TESTIMONIAL." });
    }

    const nameRes = parseText(req.body?.name, { label: "Client name", min: 2, max: 100, required: true });
    if (nameRes.error) return res.status(400).json({ error: nameRes.error });

    const companyRes = parseText(req.body?.company, { label: "Company", max: 120 });
    if (companyRes.error) return res.status(400).json({ error: companyRes.error });

    const quoteRes = parseText(req.body?.quote, {
      label: "Quote",
      min: type === "TESTIMONIAL" ? 10 : 0,
      max: 600,
      required: type === "TESTIMONIAL",
    });
    if (quoteRes.error) return res.status(400).json({ error: quoteRes.error });

    const ratingRes = parseRating(req.body?.rating);
    if (ratingRes.error) return res.status(400).json({ error: ratingRes.error });

    const orderRes = parseSortOrder(req.body?.sort_order);
    if (orderRes.error) return res.status(400).json({ error: orderRes.error });

    const isPublished = req.body?.is_published !== "false" && req.body?.is_published !== false;
    let logoUrl = String(req.body?.logo_url || "").trim();

    if (!req.file && !isSafeImageUrl(logoUrl)) {
      return res.status(400).json({ error: "Logo URL must start with https://, http://, or assets/." });
    }
    if (req.file) {
      logoUrl = await uploadToSupabaseStorage(req.supabase, req.file, "reviews");
    }

    const { data, error } = await req.supabase
      .from("reviews")
      .insert([{
        type,
        name: nameRes.value,
        company: companyRes.value,
        quote: quoteRes.value,
        logo_url: logoUrl,
        rating: ratingRes.value,
        sort_order: orderRes.value,
        is_published: isPublished,
      }])
      .select()
      .single();

    if (error) {
      if (req.file && logoUrl) await deleteFromSupabaseStorage(req.supabase, logoUrl);
      return res.status(500).json({ error: error.message });
    }
    return res.status(201).json({ review: data });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to create review." });
  }
}

export async function updateReview(req, res) {
  if (!ensureSupabase(res)) return;

  try {
    const { id } = req.params;
    const patch = {};

    const { data: existing } = await req.supabase
      .from("reviews")
      .select("type, logo_url")
      .eq("id", id)
      .maybeSingle();

    const effectiveType = req.body?.type !== undefined
      ? String(req.body.type).toUpperCase()
      : existing?.type || "TESTIMONIAL";

    if (!VALID_TYPES.has(effectiveType)) {
      return res.status(400).json({ error: "Type must be WORDMARK or TESTIMONIAL." });
    }
    if (req.body?.type !== undefined) patch.type = effectiveType;

    if (req.body?.name !== undefined) {
      const nameRes = parseText(req.body.name, { label: "Client name", min: 2, max: 100, required: true });
      if (nameRes.error) return res.status(400).json({ error: nameRes.error });
      patch.name = nameRes.value;
    }
    if (req.body?.company !== undefined) {
      const companyRes = parseText(req.body.company, { label: "Company", max: 120 });
      if (companyRes.error) return res.status(400).json({ error: companyRes.error });
      patch.company = companyRes.value;
    }
    if (req.body?.quote !== undefined) {
      const quoteRes = parseText(req.body.quote, {
        label: "Quote",
        min: effectiveType === "TESTIMONIAL" ? 10 : 0,
        max: 600,
        required: effectiveType === "TESTIMONIAL",
      });
      if (quoteRes.error) return res.status(400).json({ error: quoteRes.error });
      patch.quote = quoteRes.value;
    }
    if (req.body?.rating !== undefined) {
      const ratingRes = parseRating(req.body.rating);
      if (ratingRes.error) return res.status(400).json({ error: ratingRes.error });
      patch.rating = ratingRes.value;
    }
    if (req.body?.sort_order !== undefined) {
      const orderRes = parseSortOrder(req.body.sort_order);
      if (orderRes.error) return res.status(400).json({ error: orderRes.error });
      patch.sort_order = orderRes.value;
    }
    if (req.body?.is_published !== undefined) {
      patch.is_published = req.body.is_published !== "false" && req.body.is_published !== false;
    }
    if (req.body?.logo_url !== undefined) {
      const logoUrl = String(req.body.logo_url).trim();
      if (!req.file && !isSafeImageUrl(logoUrl)) {
        return res.status(400).json({ error: "Logo URL must start with https://, http://, or assets/." });
      }
      patch.logo_url = logoUrl;
    }

    let newUploadedUrl = "";
    if (req.file) {
      newUploadedUrl = await uploadToSupabaseStorage(req.supabase, req.file, "reviews");
      patch.logo_url = newUploadedUrl;
    }

    const { data, error } = await req.supabase
      .from("reviews")
      .update(patch)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (newUploadedUrl) await deleteFromSupabaseStorage(req.supabase, newUploadedUrl);
      return res.status(error.code === "PGRST116" ? 404 : 500).json({ error: error.message });
    }
    if (existing?.logo_url && patch.logo_url && existing.logo_url !== patch.logo_url) {
      await deleteFromSupabaseStorage(req.supabase, existing.logo_url);
    }
    return res.json({ review: data });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to update review." });
  }
}

export async function deleteReview(req, res) {
  if (!ensureSupabase(res)) return;

  const { id } = req.params;
  const { data: existing } = await req.supabase
    .from("reviews")
    .select("logo_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await req.supabase.from("reviews").delete().eq("id", id);

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  if (existing?.logo_url) {
    await deleteFromSupabaseStorage(req.supabase, existing.logo_url);
  }
  return res.json({ ok: true });
}
