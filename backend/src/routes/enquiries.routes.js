import { Router } from "express";
import {
  listEnquiries,
  submitEnquiry,
  updateEnquiryStatus,
} from "../controllers/enquiries.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", submitEnquiry);
router.get("/", requireAdmin, listEnquiries);
router.patch("/:id", requireAdmin, updateEnquiryStatus);

export default router;
