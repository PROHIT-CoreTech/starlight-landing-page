import { Router } from "express";
import authRoutes from "./auth.routes.js";
import productsRoutes from "./products.routes.js";
import reviewsRoutes from "./reviews.routes.js";
import galleryRoutes from "./gallery.routes.js";
import enquiriesRoutes from "./enquiries.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/products", productsRoutes);
router.use("/reviews", reviewsRoutes);
router.use("/gallery", galleryRoutes);
router.use("/enquiries", enquiriesRoutes);

export default router;
