import crypto from "crypto";
import path from "path";
import multer from "multer";
import { env } from "../config/env.js";

const ALLOWED_MIME = new Map([
  ["image/png", ".png"],
  ["image/jpeg", ".jpg"],
  ["image/webp", ".webp"],
]);

export const uploadImageMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new Error("Only PNG, JPEG, and WebP images are allowed."));
      return;
    }
    cb(null, true);
  },
});

export function handleUpload(req, res, next) {
  uploadImageMiddleware.single("image")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || "Invalid image upload." });
    }
    return next();
  });
}

export async function uploadToSupabaseStorage(supabaseClient, file, folder = "general") {
  const safeFolder = String(folder).replace(/[^a-z0-9-_]/gi, "").toLowerCase() || "general";
  const ext = ALLOWED_MIME.get(file.mimetype) || path.extname(file.originalname).toLowerCase() || ".png";
  const filePath = `${safeFolder}/${Date.now()}-${crypto.randomUUID()}${ext}`;

  const { error: uploadError } = await supabaseClient.storage
    .from(env.storageBucket)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || "Storage upload failed.");
  }

  const { data } = supabaseClient.storage.from(env.storageBucket).getPublicUrl(filePath);
  return data.publicUrl;
}

// Deletes an old object from the configured Supabase Storage bucket (best-effort; ignores external/local asset paths).
export async function deleteFromSupabaseStorage(supabaseClient, publicUrl) {
  if (!publicUrl || typeof publicUrl !== "string") return;

  const marker = `/storage/v1/object/public/${env.storageBucket}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return;

  const objectPath = decodeURIComponent(publicUrl.slice(idx + marker.length).split("?")[0]);
  if (!objectPath) return;

  try {
    await supabaseClient.storage.from(env.storageBucket).remove([objectPath]);
  } catch (_err) {
    // Non-fatal cleanup error; don't block DB delete/update
  }
}
