import { Router } from "express";
import { getCategories, patchCategory, postCategory } from "../controllers/catalogController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("products.view"), getCategories);
router.post("/", authenticate, authorize("products.manage"), postCategory);
router.patch("/:id", authenticate, authorize("products.manage"), patchCategory);

export default router;
