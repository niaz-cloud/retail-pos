import { prisma } from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { parsePagination } from "../utils/pagination.js";
import { resolveScopedOutletId, scopeQueryToOutlet } from "../utils/accessScope.js";

export const listInventoryStock = async (query, user) => {
  const scopedQuery = scopeQueryToOutlet(query, user);
  const { page, limit, skip } = parsePagination(scopedQuery);
  const where = {
    ...(scopedQuery.outletId ? { outletId: scopedQuery.outletId } : {}),
    ...(scopedQuery.search
      ? {
          product: {
            OR: [
              { name: { contains: scopedQuery.search, mode: "insensitive" } },
              { sku: { contains: scopedQuery.search, mode: "insensitive" } },
              { barcode: { contains: scopedQuery.search, mode: "insensitive" } },
            ],
          },
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.productStock.findMany({
      where,
      skip,
      take: limit,
      orderBy: { updatedAt: "desc" },
      include: {
        outlet: true,
        product: {
          include: {
            category: true,
            brand: true,
          },
        },
      },
    }),
    prisma.productStock.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const listInventoryHistory = async (query, user) => {
  const scopedQuery = scopeQueryToOutlet(query, user);
  const { page, limit, skip } = parsePagination(scopedQuery);
  const where = {
    ...(scopedQuery.outletId ? { outletId: scopedQuery.outletId } : {}),
    ...(scopedQuery.productId ? { productId: scopedQuery.productId } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.stockMovement.findMany({
      where,
      skip,
      take: limit,
      orderBy: { movementDate: "desc" },
      include: {
        outlet: true,
        product: true,
        user: true,
      },
    }),
    prisma.stockMovement.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

const applyStockAdjustment = async ({ outletId, productId, quantity, movementType, note, userId }) =>
  prisma.$transaction(async (tx) => {
    const stock = await tx.productStock.findUnique({
      where: {
        outletId_productId: {
          outletId,
          productId,
        },
      },
    });

    const currentQuantity = stock?.quantity ?? 0;
    const nextQuantity =
      movementType === "ADJUSTMENT_IN" ? currentQuantity + quantity : currentQuantity - quantity;

    if (nextQuantity < 0) {
      throw new ApiError(400, "Stock cannot become negative");
    }

    await tx.productStock.upsert({
      where: {
        outletId_productId: {
          outletId,
          productId,
        },
      },
      update: {
        quantity: nextQuantity,
      },
      create: {
        outletId,
        productId,
        quantity: nextQuantity,
      },
    });

    return tx.stockMovement.create({
      data: {
        outletId,
        productId,
        userId,
        movementType,
        quantity,
        note,
      },
      include: {
        outlet: true,
        product: true,
      },
    });
  });

export const createStockAdjustment = async (payload, user) =>
  applyStockAdjustment({
    ...payload,
    outletId: resolveScopedOutletId(user, payload.outletId),
    userId: user.id,
    movementType: payload.direction === "IN" ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT",
  });

export const createWastage = async (payload, user) =>
  applyStockAdjustment({
    ...payload,
    outletId: resolveScopedOutletId(user, payload.outletId),
    userId: user.id,
    movementType: "WASTAGE",
    note: payload.note ?? "Wastage entry",
  });

export const listLowStockAlerts = async (query, user) => {
  const scopedQuery = scopeQueryToOutlet(query, user);
  const stock = await prisma.productStock.findMany({
    where: {
      ...(scopedQuery.outletId ? { outletId: scopedQuery.outletId } : {}),
    },
    include: {
      outlet: true,
      product: {
        include: {
          category: true,
          brand: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return stock.filter((item) => item.quantity <= item.product.reorderLevel);
};
