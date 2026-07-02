import { Router } from "express";
import {
  forgotPassword,
  login,
  logout,
  me,
  resetPassword,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimit.js";

const router = Router();
const loginRateLimit = createRateLimiter({
  keyPrefix: "auth-login",
  limit: 5,
  windowMs: 15 * 60 * 1000,
  message: "Too many login attempts. Please wait 15 minutes and try again.",
  keyBuilder: (req) => String(req.body?.email ?? "anonymous").trim().toLowerCase(),
});
const resetRateLimit = createRateLimiter({
  keyPrefix: "auth-reset",
  limit: 3,
  windowMs: 15 * 60 * 1000,
  message: "Too many password reset attempts. Please wait 15 minutes and try again.",
  keyBuilder: (req) => String(req.body?.email ?? req.body?.token ?? "anonymous").trim().toLowerCase(),
});

router.post("/login", loginRateLimit, login);
router.post("/logout", authenticate, logout);
router.post("/forgot-password", resetRateLimit, forgotPassword);
router.post("/reset-password", resetRateLimit, resetPassword);
router.get("/me", authenticate, me);

export default router;
