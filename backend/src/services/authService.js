import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../prisma/client.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { signAccessToken } from "./tokenService.js";
import { sendPasswordResetEmail } from "./emailService.js";
import { queueNotification } from "./notificationService.js";

const buildResetSecret = (passwordHash) => `${env.jwtSecret}:${passwordHash}`;

export const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      lastLoginAt: new Date(),
    },
  });

  const token = signAccessToken(user);

  return {
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: {
        name: user.role.name,
        permissions: user.role.permissions,
      },
      outletId: user.outletId,
    },
  };
};

export const requestPasswordReset = async ({ email }) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    return {
      message: "If the account exists, password reset instructions will be sent.",
    };
  }

  const resetToken = jwt.sign(
    {
      sub: user.id,
      purpose: "password-reset",
    },
    buildResetSecret(user.passwordHash),
    {
      expiresIn: "15m",
    },
  );

  await Promise.all([
    sendPasswordResetEmail({ user, resetToken }),
    queueNotification({
      userId: user.id,
      outletId: user.outletId,
      type: "PASSWORD_RESET",
      title: "Password reset requested",
      message: "A password reset request was generated for this account.",
      link: "/forgot-password",
    }),
  ]);

  return {
    message: "If the account exists, password reset instructions will be sent.",
    ...(env.nodeEnv === "production" ? {} : { previewToken: resetToken }),
  };
};

export const resetUserPassword = async ({ token, password }) => {
  const decoded = jwt.decode(token);

  if (!decoded || typeof decoded !== "object" || !decoded.sub) {
    throw new ApiError(400, "Invalid or expired reset token");
  }

  const user = await prisma.user.findUnique({
    where: { id: String(decoded.sub) },
  });

  if (!user) {
    throw new ApiError(400, "Invalid or expired reset token");
  }

  try {
    const verified = jwt.verify(token, buildResetSecret(user.passwordHash));

    if (typeof verified !== "object" || verified.purpose !== "password-reset") {
      throw new ApiError(400, "Invalid or expired reset token");
    }
  } catch {
    throw new ApiError(400, "Invalid or expired reset token");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
    },
  });

  return {
    message: "Password reset successful",
  };
};

export const getAuthUserProfile = async (userId) =>
  prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
      outlet: true,
    },
  });
