import { Router } from "express";
import { getRoles, patchRole, postRole } from "../controllers/organizationController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("roles.view"), getRoles);
router.post("/", authenticate, authorize("roles.manage"), postRole);
router.patch("/:id", authenticate, authorize("roles.manage"), patchRole);

export default router;
