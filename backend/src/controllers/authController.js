import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  getAuthUserProfile,
  loginUser,
  requestPasswordReset,
  resetUserPassword,
} from "../services/authService.js";
import { sanitizeUser } from "../utils/serializers.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8),
});

export const login = asyncHandler(async (req, res) => {
  const payload = loginSchema.parse(req.body);
  const result = await loginUser(payload);
  await req.rateLimit?.clear?.();

  res.json(
    apiResponse({
      message: "Login successful",
      data: result,
    }),
  );
});

export const logout = asyncHandler(async (req, res) => {
  res.json(
    apiResponse({
      message: "Logout successful",
    }),
  );
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const payload = forgotPasswordSchema.parse(req.body);
  const result = await requestPasswordReset(payload);

  res.json(
    apiResponse({
      message: "Password reset instructions queued",
      data: result,
    }),
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await resetUserPassword(resetPasswordSchema.parse(req.body));

  res.json(
    apiResponse({
      message: result.message,
    }),
  );
});

export const me = asyncHandler(async (req, res) => {
  const profile = await getAuthUserProfile(req.user.id);

  res.json(
    apiResponse({
      data: sanitizeUser(profile),
    }),
  );
});
