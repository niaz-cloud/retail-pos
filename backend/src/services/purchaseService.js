import { prisma } from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { parsePagination } from "../utils/pagination.js";
import { enforceOutletAccess, resolveScopedOutletId, scopeQueryToOutlet } from "../utils/accessScope.js";
import { env } from "../config/env.js";
import { sendPurchaseNotificationEmail } from "./emailService.js";
import { queueNotification } from "./notificationService.js";

const toMoney = (value) => Number(Number(value ?? 0).toFixed(2));
const createReferenceNo = () => `PUR-${Date.now()}`;

const getAccessibleAccount = async (tx, accountId, user) => {
  const account = await tx.account.findUnique({
    where: { id: accountId },
  });

  if (!account) {
    throw new ApiError(404, "Account not found");
  }

  enforceOutletAccess(user, account.outletId, {
    allowGlobal: true,
    message: "You do not have access to the selected account",
  });

  return account;
};

const ensureAccountMatchesOutlet = (account, outletId, label) => {
  if (account.outletId && account.outletId !== outletId) {
    throw new ApiError(400, `${label} account must belong to the same outlet`);
  }
};

export const listPurchases = async (query, user) => {
  const scopedQuery = scopeQueryToOutlet(query, user);
  const { page, limit, skip } = parsePagination(scopedQuery);
  const where = {
    ...(scopedQuery.outletId ? { outletId: scopedQuery.outletId } : {}),
    ...(scopedQuery.supplierId ? { supplierId: scopedQuery.supplierId } : {}),
    ...(scopedQuery.status ? { status: scopedQuery.status } : {}),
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

export const getPurchaseById = async (id, user, db = prisma) => {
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

  enforceOutletAccess(user, purchase.outletId);

  return purchase;
};

export const createPurchaseOrder = async (payload, user) =>
  prisma.$transaction(async (tx) => {
    const outletId = resolveScopedOutletId(user, payload.outletId);

    if (payload.accountId) {
      const account = await getAccessibleAccount(tx, payload.accountId, user);
      ensureAccountMatchesOutlet(account, outletId, "Payment");
    }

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
        outletId,
        supplierId: payload.supplierId,
        createdById: user.id,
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

    return getPurchaseById(purchase.id, user, tx);
  });

export const receivePurchaseGoods = async (purchaseId, user) => {
  const result = await prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.findUnique({
      where: { id: purchaseId },
      include: { items: true },
    });

    if (!purchase) {
      throw new ApiError(404, "Purchase not found");
    }

    enforceOutletAccess(user, purchase.outletId);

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
          userId: user.id,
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

    return getPurchaseById(purchase.id, user, tx);
  });

  await Promise.all([
    queueNotification({
      outletId: result.outletId,
      userId: user.id,
      type: "PURCHASE_COMPLETED",
      title: "Purchase received",
      message: `${result.referenceNo} has been received into stock.`,
      link: "/purchases",
    }),
    sendPurchaseNotificationEmail({
      to: result.outlet?.email || env.companyEmail,
      referenceNo: result.referenceNo,
      supplierName: result.supplier?.companyName ?? "Supplier",
      grandTotal: Number(result.grandTotal).toFixed(2),
    }),
  ]);

  return result;
};

export const returnPurchaseItems = async (purchaseId, payload, user) =>
  prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.findUnique({
      where: { id: purchaseId },
      include: { items: true },
    });

    if (!purchase) {
      throw new ApiError(404, "Purchase not found");
    }

    enforceOutletAccess(user, purchase.outletId);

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
          userId: user.id,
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

    return getPurchaseById(purchase.id, user, tx);
  });
