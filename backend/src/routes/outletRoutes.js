import { Router } from "express";
import {
  getOutlet,
  getOutlets,
  patchOutlet,
  postOutlet,
} from "../controllers/organizationController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("outlets.view"), getOutlets);
router.post("/", authenticate, authorize("outlets.manage"), postOutlet);
router.get("/:id", authenticate, authorize("outlets.view"), getOutlet);
router.patch("/:id", authenticate, authorize("outlets.manage"), patchOutlet);

export default router;
