import { ensureSupabase, supabasePublic } from "../config/supabase.js";
import { deleteFromSupabaseStorage, uploadToSupabaseStorage } from "../middleware/upload.middleware.js";
import { isSafeImageUrl, parseSortOrder, parseText } from "../utils/validators.js";

const VALID_SECTIONS = new Set(["HERO", "GALLERY", "INDUSTRY"]);

export async function listGallery(req, res) {
  if (!ensureSupabase(res)) return;

  const section = req.query.section ? String(req.query.section).toUpperCase() : null;

  let query = supabasePublic
    .from("gallery_items")
    .select("*")
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (section && VALID_SECTIONS.has(section)) {
    query = query.eq("section", section);
  }

  const { data, error } = await query;
  if (error) {
    return res.status(500).json({ error: error.message });
  }
  return res.json({ items: data || [] });
}

export async function listGalleryAdmin(req, res) {
  if (!ensureSupabase(res)) return;

  const { data, error } = await req.supabase
    .from("gallery_items")
    .select("*")
    .order("section", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  return res.json({ items: data || [] });
}

export async function createGalleryItem(req, res) {
  if (!ensureSupabase(res)) return;

  try {
    const section = String(req.body?.section || "GALLERY").toUpperCase();
    if (!VALID_SECTIONS.has(section)) {
      return res.status(400).json({ error: "Section must be HERO, GALLERY, or INDUSTRY." });
    }

    const titleRes = parseText(req.body?.title, { label: "Image title", min: 2, max: 120, required: true });
    if (titleRes.error) return res.status(400).json({ error: titleRes.error });

    const altRes = parseText(req.body?.alt_text || titleRes.value, { label: "Alt text", max: 200 });
    if (altRes.error) return res.status(400).json({ error: altRes.error });

    const orderRes = parseSortOrder(req.body?.sort_order);
    if (orderRes.error) return res.status(400).json({ error: orderRes.error });

    const isPublished = req.body?.is_published !== "false" && req.body?.is_published !== false;
    let imageUrl = String(req.body?.image_url || "").trim();

    if (!req.file && !imageUrl) {
      return res.status(400).json({ error: "Upload an image file or provide an image URL." });
    }
    if (!req.file && !isSafeImageUrl(imageUrl)) {
      return res.status(400).json({ error: "Image URL must start with https://, http://, or assets/." });
    }
    if (req.file) {
      imageUrl = await uploadToSupabaseStorage(req.supabase, req.file, "gallery");
    }

    const { data, error } = await req.supabase
      .from("gallery_items")
      .insert([{
        section,
        title: titleRes.value,
        alt_text: altRes.value,
        image_url: imageUrl,
        sort_order: orderRes.value,
        is_published: isPublished,
      }])
      .select()
      .single();

    if (error) {
      if (req.file && imageUrl) await deleteFromSupabaseStorage(req.supabase, imageUrl);
      return res.status(500).json({ error: error.message });
    }
    return res.status(201).json({ item: data });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to add gallery item." });
  }
}

export async function updateGalleryItem(req, res) {
  if (!ensureSupabase(res)) return;

  try {
    const { id } = req.params;
    const patch = {};

    if (req.body?.section !== undefined) {
      const section = String(req.body.section).toUpperCase();
      if (!VALID_SECTIONS.has(section)) return res.status(400).json({ error: "Invalid gallery section." });
      patch.section = section;
    }
    if (req.body?.title !== undefined) {
      const titleRes = parseText(req.body.title, { label: "Image title", min: 2, max: 120, required: true });
      if (titleRes.error) return res.status(400).json({ error: titleRes.error });
      patch.title = titleRes.value;
    }
    if (req.body?.alt_text !== undefined) {
      const altRes = parseText(req.body.alt_text, { label: "Alt text", max: 200 });
      if (altRes.error) return res.status(400).json({ error: altRes.error });
      patch.alt_text = altRes.value;
    }
    if (req.body?.sort_order !== undefined) {
      const orderRes = parseSortOrder(req.body.sort_order);
      if (orderRes.error) return res.status(400).json({ error: orderRes.error });
      patch.sort_order = orderRes.value;
    }
    if (req.body?.is_published !== undefined) {
      patch.is_published = req.body.is_published !== "false" && req.body.is_published !== false;
    }
    if (req.body?.image_url !== undefined) {
      const imageUrl = String(req.body.image_url).trim();
      if (!req.file && imageUrl && !isSafeImageUrl(imageUrl)) {
        return res.status(400).json({ error: "Image URL must start with https://, http://, or assets/." });
      }
      patch.image_url = imageUrl;
    }

    const { data: existing } = await req.supabase
      .from("gallery_items")
      .select("image_url")
      .eq("id", id)
      .maybeSingle();

    let newUploadedUrl = "";
    if (req.file) {
      newUploadedUrl = await uploadToSupabaseStorage(req.supabase, req.file, "gallery");
      patch.image_url = newUploadedUrl;
    }

    const effectiveUrl = patch.image_url !== undefined ? patch.image_url : existing?.image_url;
    if (!effectiveUrl) {
      if (newUploadedUrl) await deleteFromSupabaseStorage(req.supabase, newUploadedUrl);
      return res.status(400).json({ error: "Upload an image file or provide an image URL." });
    }

    const { data, error } = await req.supabase
      .from("gallery_items")
      .update(patch)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (newUploadedUrl) await deleteFromSupabaseStorage(req.supabase, newUploadedUrl);
      return res.status(error.code === "PGRST116" ? 404 : 500).json({ error: error.message });
    }
    if (existing?.image_url && patch.image_url && existing.image_url !== patch.image_url) {
      await deleteFromSupabaseStorage(req.supabase, existing.image_url);
    }
    return res.json({ item: data });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to update gallery item." });
  }
}

export async function deleteGalleryItem(req, res) {
  if (!ensureSupabase(res)) return;

  const { id } = req.params;
  const { data: existing } = await req.supabase
    .from("gallery_items")
    .select("image_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await req.supabase.from("gallery_items").delete().eq("id", id);

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  if (existing?.image_url) {
    await deleteFromSupabaseStorage(req.supabase, existing.image_url);
  }
  return res.json({ ok: true });
}
