import jwt from "jsonwebtoken";
import { prisma } from "../prisma/client.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return next(new ApiError(401, "Authentication required"));
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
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

    if (!user) {
      return next(new ApiError(401, "User not found"));
    }

    req.user = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      outletId: user.outletId,
      role: user.role.name,
      permissions: user.role.permissions.map((item) => item.permission.code),
    };

    next();
  } catch (error) {
    next(new ApiError(401, "Invalid or expired token"));
  }
};

export const authorize =
  (...requiredPermissions) =>
  (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required"));
    }

    if (req.user.role === "Super Admin") {
      return next();
    }

    const hasPermission = requiredPermissions.every((permission) =>
      req.user.permissions.includes(permission),
    );

    if (!hasPermission) {
      return next(new ApiError(403, "You do not have permission to access this resource"));
    }

    next();
  };
