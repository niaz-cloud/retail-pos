import { Router } from "express";
import {
  getUser,
  getUsers,
  patchUser,
  patchUserStatus,
  postUser,
} from "../controllers/organizationController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("users.view"), getUsers);
router.post("/", authenticate, authorize("users.manage"), postUser);
router.get("/:id", authenticate, authorize("users.view"), getUser);
router.patch("/:id", authenticate, authorize("users.manage"), patchUser);
router.patch("/:id/status", authenticate, authorize("users.manage"), patchUserStatus);

export default router;
