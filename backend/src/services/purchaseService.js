import { prisma } from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { parsePagination } from "../utils/pagination.js";

const toMoney = (value) => Number(Number(value ?? 0).toFixed(2));
const createReferenceNo = () => `PUR-${Date.now()}`;

export const listPurchases = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const where = {
    ...(query.outletId ? { outletId: query.outletId } : {}),
    ...(query.supplierId ? { supplierId: query.supplierId } : {}),
    ...(query.status ? { status: query.status } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.purchase.findMany({
      where,
      skip,
      take: limit,
      orderBy: { purchaseDate: "desc" },
      include: {
        outlet: true,
        supplier: true,
        createdBy: true,
        items: {
          include: { product: true },
        },
        payments: true,
      },
    }),
    prisma.purchase.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const getPurchaseById = async (id, db = prisma) => {
  const purchase = await db.purchase.findUnique({
    where: { id },
    include: {
      outlet: true,
      supplier: true,
      createdBy: true,
      items: {
        include: { product: true },
      },
      payments: true,
    },
  });

  if (!purchase) {
    throw new ApiError(404, "Purchase not found");
  }

  return purchase;
};

export const createPurchaseOrder = async (payload, userId) =>
  prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: {
        id: {
          in: payload.items.map((item) => item.productId),
        },
      },
    });

    if (products.length !== payload.items.length) {
      throw new ApiError(400, "One or more products are invalid");
    }

    let subTotal = 0;
    const purchaseItems = payload.items.map((item) => {
      const lineTotal = toMoney(Number(item.quantity) * Number(item.unitCost) - Number(item.discountAmount ?? 0));
      subTotal += lineTotal;
      return {
        productId: item.productId,
        quantity: Number(item.quantity),
        unitCost: Number(item.unitCost),
        discountAmount: Number(item.discountAmount ?? 0),
        lineTotal,
      };
    });

    const grandTotal = toMoney(subTotal - Number(payload.discountAmount ?? 0));
    const paidAmount = toMoney(payload.paidAmount ?? 0);
    const dueAmount = toMoney(grandTotal - paidAmount);

    const purchase = await tx.purchase.create({
      data: {
        outletId: payload.outletId,
        supplierId: payload.supplierId,
        createdById: userId,
        referenceNo: createReferenceNo(),
        status: "ORDERED",
        subTotal,
        discountAmount: Number(payload.discountAmount ?? 0),
        paidAmount,
        dueAmount,
        grandTotal,
        note: payload.note ?? null,
        items: {
          create: purchaseItems,
        },
      },
    });

    if (paidAmount > 0 && payload.accountId) {
      await tx.payment.create({
        data: {
          accountId: payload.accountId,
          purchaseId: purchase.id,
          supplierId: payload.supplierId,
          referenceType: "PURCHASE",
          direction: "OUT",
          paymentMethod: payload.paymentMethod ?? "CASH",
          amount: paidAmount,
          note: payload.note ?? null,
        },
      });

      await tx.account.update({
        where: { id: payload.accountId },
        data: {
          currentBalance: {
            decrement: paidAmount,
          },
        },
      });
    }

    const lastLedger = await tx.supplierLedger.findFirst({
      where: { supplierId: payload.supplierId },
      orderBy: { createdAt: "desc" },
    });
    const supplier = await tx.supplier.findUnique({
      where: { id: payload.supplierId },
    });
    const currentBalance = Number(lastLedger?.balance ?? supplier?.openingDue ?? 0);
    const nextBalance = toMoney(currentBalance + dueAmount);

    await tx.supplierLedger.create({
      data: {
        supplierId: payload.supplierId,
        purchaseId: purchase.id,
        debit: grandTotal,
        credit: paidAmount,
        balance: nextBalance,
        note: `Purchase ${purchase.referenceNo}`,
      },
    });

    return getPurchaseById(purchase.id, tx);
  });

export const receivePurchaseGoods = async (purchaseId, userId) =>
  prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.findUnique({
      where: { id: purchaseId },
      include: { items: true },
    });

    if (!purchase) {
      throw new ApiError(404, "Purchase not found");
    }

    if (purchase.status === "RECEIVED") {
      throw new ApiError(400, "This purchase has already been received");
    }

    for (const item of purchase.items) {
      const stock = await tx.productStock.findUnique({
        where: {
          outletId_productId: {
            outletId: purchase.outletId,
            productId: item.productId,
          },
        },
      });

      await tx.productStock.upsert({
        where: {
          outletId_productId: {
            outletId: purchase.outletId,
            productId: item.productId,
          },
        },
        update: {
          quantity: (stock?.quantity ?? 0) + item.quantity,
        },
        create: {
          outletId: purchase.outletId,
          productId: item.productId,
          quantity: item.quantity,
        },
      });

      await tx.stockMovement.create({
        data: {
          outletId: purchase.outletId,
          productId: item.productId,
          userId,
          purchaseId: purchase.id,
          movementType: "PURCHASE",
          quantity: item.quantity,
          note: `GRN for ${purchase.referenceNo}`,
        },
      });
    }

    await tx.purchase.update({
      where: { id: purchase.id },
      data: { status: "RECEIVED" },
    });

    return getPurchaseById(purchase.id, tx);
  });

export const returnPurchaseItems = async (purchaseId, payload, userId) =>
  prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.findUnique({
      where: { id: purchaseId },
      include: { items: true },
    });

    if (!purchase) {
      throw new ApiError(404, "Purchase not found");
    }

    for (const requestedItem of payload.items) {
      const purchaseItem = purchase.items.find((item) => item.productId === requestedItem.productId);

      if (!purchaseItem) {
        throw new ApiError(400, "Returned product not found in purchase");
      }

      const stock = await tx.productStock.findUnique({
        where: {
          outletId_productId: {
            outletId: purchase.outletId,
            productId: requestedItem.productId,
          },
        },
      });

      if (!stock || stock.quantity < requestedItem.quantity) {
        throw new ApiError(400, "Insufficient stock to return this purchase item");
      }

      await tx.productStock.update({
        where: {
          outletId_productId: {
            outletId: purchase.outletId,
            productId: requestedItem.productId,
          },
        },
        data: {
          quantity: {
            decrement: requestedItem.quantity,
          },
        },
      });

      await tx.stockMovement.create({
        data: {
          outletId: purchase.outletId,
          productId: requestedItem.productId,
          userId,
          purchaseId: purchase.id,
          movementType: "PURCHASE_RETURN",
          quantity: requestedItem.quantity,
          note: payload.note ?? `Purchase return for ${purchase.referenceNo}`,
        },
      });
    }

    await tx.purchase.update({
      where: { id: purchase.id },
      data: { status: "RETURNED" },
    });

    return getPurchaseById(purchase.id, tx);
  });
