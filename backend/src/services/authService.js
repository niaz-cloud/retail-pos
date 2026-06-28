import bcrypt from "bcryptjs";
import { prisma } from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { signAccessToken } from "./tokenService.js";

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

export const requestPasswordReset = async ({ email }) => ({
  email,
  message: "Password reset flow should generate a token and deliver it via email or SMS.",
});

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
