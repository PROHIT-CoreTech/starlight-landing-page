import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  listProducts,
  listProductsAdmin,
  updateProduct,
} from "../controllers/products.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { handleUpload } from "../middleware/upload.middleware.js";

const router = Router();

router.get("/", listProducts);
router.get("/admin", requireAdmin, listProductsAdmin);
router.post("/", requireAdmin, handleUpload, createProduct);
router.put("/:id", requireAdmin, handleUpload, updateProduct);
router.delete("/:id", requireAdmin, deleteProduct);

export default router;
