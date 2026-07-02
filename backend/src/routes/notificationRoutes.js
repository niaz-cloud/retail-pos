import { Router } from "express";
import {
  getNotifications,
  readAllNotifications,
  readNotification,
} from "../controllers/notificationController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, getNotifications);
router.post("/read-all", authenticate, readAllNotifications);
router.post("/:id/read", authenticate, readNotification);

export default router;
