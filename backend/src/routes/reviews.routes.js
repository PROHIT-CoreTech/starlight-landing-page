import { Router } from "express";
import {
  createReview,
  deleteReview,
  listReviews,
  listReviewsAdmin,
  updateReview,
} from "../controllers/reviews.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { handleUpload } from "../middleware/upload.middleware.js";

const router = Router();

router.get("/", listReviews);
router.get("/admin", requireAdmin, listReviewsAdmin);
router.post("/", requireAdmin, handleUpload, createReview);
router.put("/:id", requireAdmin, handleUpload, updateReview);
router.delete("/:id", requireAdmin, deleteReview);

export default router;
