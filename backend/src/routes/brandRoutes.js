import { Router } from "express";
import { getBrands, patchBrand, postBrand } from "../controllers/catalogController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("products.view"), getBrands);
router.post("/", authenticate, authorize("products.manage"), postBrand);
router.patch("/:id", authenticate, authorize("products.manage"), patchBrand);

export default router;
