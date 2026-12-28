import { Router } from "express";
import {
  createGalleryItem,
  deleteGalleryItem,
  listGallery,
  listGalleryAdmin,
  updateGalleryItem,
} from "../controllers/gallery.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { handleUpload } from "../middleware/upload.middleware.js";

const router = Router();

router.get("/", listGallery);
router.get("/admin", requireAdmin, listGalleryAdmin);
router.post("/", requireAdmin, handleUpload, createGalleryItem);
router.put("/:id", requireAdmin, handleUpload, updateGalleryItem);
router.delete("/:id", requireAdmin, deleteGalleryItem);

export default router;
