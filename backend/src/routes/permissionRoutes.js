import { Router } from "express";
import { getPermissions } from "../controllers/organizationController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("roles.view"), getPermissions);

export default router;
