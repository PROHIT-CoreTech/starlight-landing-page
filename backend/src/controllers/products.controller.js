import { ensureSupabase, supabasePublic } from "../config/supabase.js";
import { deleteFromSupabaseStorage, uploadToSupabaseStorage } from "../middleware/upload.middleware.js";
import { isSafeImageUrl, parseSortOrder, parseText } from "../utils/validators.js";

const VALID_CATEGORIES = new Set(["architectural", "displays", "led"]);

export async function listProducts(req, res) {
  if (!ensureSupabase(res)) return;

  const category = req.query.category ? String(req.query.category) : null;

  let query = supabasePublic
    .from("products")
    .select("*")
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (category && VALID_CATEGORIES.has(category)) {
    query = query.eq("category", category);
  }

  const { data, error } = await query;
  if (error) {
    return res.status(500).json({ error: error.message });
  }
  return res.json({ products: data || [] });
}

export async function listProductsAdmin(req, res) {
  if (!ensureSupabase(res)) return;

  const { data, error } = await req.supabase
    .from("products")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  return res.json({ products: data || [] });
}

export async function createProduct(req, res) {
  if (!ensureSupabase(res)) return;

  try {
    const titleRes = parseText(req.body?.title, { label: "Product title", min: 2, max: 100, required: true });
    if (titleRes.error) return res.status(400).json({ error: titleRes.error });

    const subtitleRes = parseText(req.body?.subtitle, { label: "Subtitle", max: 160 });
    if (subtitleRes.error) return res.status(400).json({ error: subtitleRes.error });

    const category = String(req.body?.category || "architectural").trim();
    if (!VALID_CATEGORIES.has(category)) {
      return res.status(400).json({ error: "Invalid product category." });
    }

    const orderRes = parseSortOrder(req.body?.sort_order);
    if (orderRes.error) return res.status(400).json({ error: orderRes.error });

    const isPublished = req.body?.is_published !== "false" && req.body?.is_published !== false;
    let imageUrl = String(req.body?.image_url || "").trim();

    if (!req.file && !isSafeImageUrl(imageUrl)) {
      return res.status(400).json({ error: "Image URL must start with https://, http://, or assets/." });
    }
    if (req.file) {
      imageUrl = await uploadToSupabaseStorage(req.supabase, req.file, "products");
    }

    const { data, error } = await req.supabase
      .from("products")
      .insert([{
        title: titleRes.value,
        subtitle: subtitleRes.value,
        category,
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
    return res.status(201).json({ product: data });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to create product." });
  }
}

export async function updateProduct(req, res) {
  if (!ensureSupabase(res)) return;

  try {
    const { id } = req.params;
    const patch = {};

    if (req.body?.title !== undefined) {
      const titleRes = parseText(req.body.title, { label: "Product title", min: 2, max: 100, required: true });
      if (titleRes.error) return res.status(400).json({ error: titleRes.error });
      patch.title = titleRes.value;
    }
    if (req.body?.subtitle !== undefined) {
      const subtitleRes = parseText(req.body.subtitle, { label: "Subtitle", max: 160 });
      if (subtitleRes.error) return res.status(400).json({ error: subtitleRes.error });
      patch.subtitle = subtitleRes.value;
    }
    if (req.body?.category !== undefined) {
      const category = String(req.body.category).trim();
      if (!VALID_CATEGORIES.has(category)) return res.status(400).json({ error: "Invalid product category." });
      patch.category = category;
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
      if (!req.file && !isSafeImageUrl(imageUrl)) {
        return res.status(400).json({ error: "Image URL must start with https://, http://, or assets/." });
      }
      patch.image_url = imageUrl;
    }

    const { data: existing } = await req.supabase
      .from("products")
      .select("image_url")
      .eq("id", id)
      .maybeSingle();

    let newUploadedUrl = "";
    if (req.file) {
      newUploadedUrl = await uploadToSupabaseStorage(req.supabase, req.file, "products");
      patch.image_url = newUploadedUrl;
    }

    const { data, error } = await req.supabase
      .from("products")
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
    return res.json({ product: data });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to update product." });
  }
}

export async function deleteProduct(req, res) {
  if (!ensureSupabase(res)) return;

  const { id } = req.params;
  const { data: existing } = await req.supabase
    .from("products")
    .select("image_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await req.supabase.from("products").delete().eq("id", id);

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  if (existing?.image_url) {
    await deleteFromSupabaseStorage(req.supabase, existing.image_url);
  }
  return res.json({ ok: true });
}
