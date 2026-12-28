import { Router } from "express";
import { login, logout, me } from "../controllers/auth.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/login", login);
router.post("/logout", requireAdmin, logout);
router.get("/me", requireAdmin, me);

export default router;
