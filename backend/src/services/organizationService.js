import bcrypt from "bcryptjs";
import { AccountType } from "@prisma/client";
import { prisma } from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { enforceOutletAccess, scopeQueryToOutlet } from "../utils/accessScope.js";
import { normalizeNullable, parsePagination } from "../utils/pagination.js";
import { sendWelcomeEmail } from "./emailService.js";
import { queueNotification } from "./notificationService.js";

const buildOutletAccountCodePrefix = (code) => {
  const normalized = String(code ?? "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();

  return normalized || "OUTLET";
};

const buildDefaultOutletAccounts = (outlet) => {
  const prefix = buildOutletAccountCodePrefix(outlet.code);

  return [
    {
      outletId: outlet.id,
      name: `${outlet.name} Cash Account`,
      code: `${prefix}-CASH`,
      type: AccountType.CASH,
      isSystem: true,
    },
    {
      outletId: outlet.id,
      name: `${outlet.name} Bank Account`,
      code: `${prefix}-BANK`,
      type: AccountType.BANK,
      isSystem: true,
    },
    {
      outletId: outlet.id,
      name: `${outlet.name} Mobile Banking`,
      code: `${prefix}-MOB`,
      type: AccountType.MOBILE_BANKING,
      isSystem: true,
    },
  ];
};

export const listOutlets = async (query, user) => {
  const scopedQuery = scopeQueryToOutlet(query, user);
  const { page, limit, skip } = parsePagination(scopedQuery);
  const where = scopedQuery.search
    ? {
        OR: [
          { name: { contains: scopedQuery.search, mode: "insensitive" } },
          { code: { contains: scopedQuery.search, mode: "insensitive" } },
        ],
      }
    : {
        ...(scopedQuery.outletId ? { id: scopedQuery.outletId } : {}),
      };

  if (scopedQuery.outletId) {
    where.id = scopedQuery.outletId;
  }

  const [rows, total] = await Promise.all([
    prisma.outlet.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { users: true, sales: true, productStocks: true },
        },
      },
    }),
    prisma.outlet.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const getOutletById = async (id, user) => {
  const outlet = await prisma.outlet.findUnique({
    where: { id },
    include: {
      _count: {
        select: { users: true, sales: true, productStocks: true },
      },
    },
  });

  if (!outlet) {
    throw new ApiError(404, "Outlet not found");
  }

  enforceOutletAccess(user, outlet.id);

  return outlet;
};

export const createOutlet = async (payload) =>
  prisma.$transaction(async (tx) => {
    const outlet = await tx.outlet.create({
      data: {
        name: payload.name,
        code: payload.code,
        address: normalizeNullable(payload.address),
        phone: normalizeNullable(payload.phone),
        email: normalizeNullable(payload.email),
        logoUrl: normalizeNullable(payload.logoUrl),
        managerName: normalizeNullable(payload.managerName),
      },
    });

    await tx.account.createMany({
      data: buildDefaultOutletAccounts(outlet),
    });

    return outlet;
  });

export const updateOutlet = async (id, payload, user) => {
  await getOutletById(id, user);

  return prisma.outlet.update({
    where: { id },
    data: {
      name: payload.name,
      code: payload.code,
      address: normalizeNullable(payload.address),
      phone: normalizeNullable(payload.phone),
      email: normalizeNullable(payload.email),
      logoUrl: normalizeNullable(payload.logoUrl),
      managerName: normalizeNullable(payload.managerName),
    },
  });
};

export const listRoles = async () =>
  prisma.role.findMany({
    orderBy: { name: "asc" },
    include: {
      permissions: {
        include: { permission: true },
      },
      _count: {
        select: { users: true },
      },
    },
  });

export const createRole = async (payload) => {
  const permissions = await prisma.permission.findMany({
    where: {
      code: {
        in: payload.permissionCodes,
      },
    },
  });

  return prisma.role.create({
    data: {
      name: payload.name,
      description: normalizeNullable(payload.description),
      permissions: {
        create: permissions.map((permission) => ({
          permissionId: permission.id,
        })),
      },
    },
    include: {
      permissions: {
        include: { permission: true },
      },
    },
  });
};

export const updateRole = async (id, payload) => {
  const existing = await prisma.role.findUnique({ where: { id } });

  if (!existing) {
    throw new ApiError(404, "Role not found");
  }

  const permissions =
    payload.permissionCodes === undefined
      ? null
      : await prisma.permission.findMany({
          where: {
            code: {
              in: payload.permissionCodes,
            },
          },
        });

  return prisma.role.update({
    where: { id },
    data: {
      name: payload.name ?? existing.name,
      description:
        payload.description === undefined
          ? existing.description
          : normalizeNullable(payload.description),
      ...(permissions
        ? {
            permissions: {
              deleteMany: {},
              create: permissions.map((permission) => ({
                permissionId: permission.id,
              })),
            },
          }
        : {}),
    },
    include: {
      permissions: {
        include: { permission: true },
      },
    },
  });
};

export const listPermissions = async () =>
  prisma.permission.findMany({
    orderBy: [{ module: "asc" }, { code: "asc" }],
  });

export const listUsers = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const where = query.search
    ? {
        OR: [
          { fullName: { contains: query.search, mode: "insensitive" } },
          { email: { contains: query.search, mode: "insensitive" } },
          { phone: { contains: query.search, mode: "insensitive" } },
        ],
      }
    : {};

  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        role: true,
        outlet: true,
      },
    }),
    prisma.user.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const getUserById = async (id) => {
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      role: {
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      },
      outlet: true,
    },
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user;
};

export const createUser = async (payload) => {
  const passwordHash = await bcrypt.hash(payload.password, 10);

  const user = await prisma.user.create({
    data: {
      roleId: payload.roleId,
      outletId: normalizeNullable(payload.outletId),
      fullName: payload.fullName,
      email: payload.email,
      phone: normalizeNullable(payload.phone),
      avatarUrl: normalizeNullable(payload.avatarUrl),
      passwordHash,
      status: payload.status ?? "ACTIVE",
    },
    include: {
      role: true,
      outlet: true,
    },
  });

  await Promise.all([
    sendWelcomeEmail(user),
    queueNotification({
      userId: user.id,
      outletId: user.outletId,
      type: "USER_CREATED",
      title: "User account created",
      message: `${user.fullName} has been added to Retail POS.`,
      link: "/users",
    }),
  ]);

  return user;
};

export const updateUser = async (id, payload) => {
  const existing = await getUserById(id);
  const data = {
    roleId: payload.roleId ?? existing.roleId,
    outletId:
      payload.outletId === undefined ? existing.outletId : normalizeNullable(payload.outletId),
    fullName: payload.fullName ?? existing.fullName,
    email: payload.email ?? existing.email,
    phone: payload.phone === undefined ? existing.phone : normalizeNullable(payload.phone),
    avatarUrl:
      payload.avatarUrl === undefined ? existing.avatarUrl : normalizeNullable(payload.avatarUrl),
    status: payload.status ?? existing.status,
  };

  if (payload.password) {
    data.passwordHash = await bcrypt.hash(payload.password, 10);
  }

  return prisma.user.update({
    where: { id },
    data,
    include: {
      role: true,
      outlet: true,
    },
  });
};

export const updateUserStatus = async (id, status) => {
  await getUserById(id);

  return prisma.user.update({
    where: { id },
    data: { status },
    include: {
      role: true,
      outlet: true,
    },
  });
};
