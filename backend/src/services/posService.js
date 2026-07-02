import { prisma } from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { enforceOutletAccess, resolveScopedOutletId, scopeQueryToOutlet } from "../utils/accessScope.js";
import { listAccounts } from "./accountingService.js";
import { sendLowStockAlertEmail, sendSaleReceiptEmail } from "./emailService.js";
import { queueNotification } from "./notificationService.js";
import { listOutlets } from "./organizationService.js";

const toMoney = (value) => Number(Number(value ?? 0).toFixed(2));

const createInvoiceNo = () => `INV-${Date.now()}`;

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

export const listSales = async (query, user) => {
  const scopedQuery = scopeQueryToOutlet(query, user);

  return prisma.sale.findMany({
    where: {
      ...(scopedQuery.outletId ? { outletId: scopedQuery.outletId } : {}),
      ...(scopedQuery.customerId ? { customerId: scopedQuery.customerId } : {}),
    },
    include: {
      outlet: true,
      customer: true,
      createdBy: true,
      items: {
        include: { product: true },
      },
      payments: true,
    },
    orderBy: { saleDate: "desc" },
    take: Number(scopedQuery.limit ?? 20),
  });
};

export const getPosContext = async (query, user) => {
  const outletResult = await listOutlets({ ...query, limit: 100 }, user);
  const derivedOutletId =
    query.outletId ??
    (outletResult.rows.length === 1 ? outletResult.rows[0].id : null);
  const accountResult = await listAccounts(
    {
      limit: 100,
      ...(derivedOutletId ? { outletId: derivedOutletId } : {}),
    },
    user,
  );

  return {
    outlets: outletResult.rows,
    accounts: accountResult.rows,
    selectedOutletId: derivedOutletId,
  };
};

export const getSaleById = async (id, user, db = prisma) => {
  const sale = await db.sale.findUnique({
    where: { id },
    include: {
      outlet: true,
      customer: true,
      createdBy: true,
      items: {
        include: { product: true },
      },
      payments: true,
    },
  });

  if (!sale) {
    throw new ApiError(404, "Sale not found");
  }

  enforceOutletAccess(user, sale.outletId);

  return sale;
};

export const recordSalePayment = async ({ saleId, accountId, amount, paymentMethod, note }, user) =>
  prisma.$transaction(async (tx) => {
    const sale = await tx.sale.findUnique({
      where: { id: saleId },
    });

    if (!sale) {
      throw new ApiError(404, "Sale not found");
    }

    enforceOutletAccess(user, sale.outletId);

    const account = await getAccessibleAccount(tx, accountId, user);
    ensureAccountMatchesOutlet(account, sale.outletId, "Collection");

    if (Number(sale.dueAmount) <= 0) {
      throw new ApiError(400, "This sale has no due amount");
    }

    if (Number(amount) > Number(sale.dueAmount)) {
      throw new ApiError(400, "Collected amount cannot exceed the due amount");
    }

    const payment = await tx.payment.create({
      data: {
        accountId,
        saleId,
        customerId: sale.customerId,
        referenceType: "SALE",
        direction: "IN",
        paymentMethod,
        amount,
        note: note ?? null,
      },
    });

    const paidAmount = Number(sale.paidAmount) + Number(amount);
    const dueAmount = Number(sale.grandTotal) - paidAmount;

    await tx.sale.update({
      where: { id: saleId },
      data: {
        paidAmount,
        dueAmount,
        status: dueAmount > 0 ? "PARTIAL" : "COMPLETED",
      },
    });

    await tx.account.update({
      where: { id: accountId },
      data: {
        currentBalance: {
          increment: amount,
        },
      },
    });

    const receivableAccount = await tx.account.findFirst({
      where: { code: "ACC-AR-001" },
    });

    if (receivableAccount) {
      await tx.journalEntry.create({
        data: {
          accountId: receivableAccount.id,
          userId: user.id,
          referenceType: "SALE",
          referenceId: saleId,
          description: `Due collection for ${sale.invoiceNo}`,
          credit: amount,
        },
      });
    }

    if (sale.customerId) {
      const lastLedger = await tx.customerLedger.findFirst({
        where: { customerId: sale.customerId },
        orderBy: { createdAt: "desc" },
      });
      const nextBalance = Number(lastLedger?.balance ?? 0) - Number(amount);

      await tx.customerLedger.create({
        data: {
          customerId: sale.customerId,
          paymentId: payment.id,
          credit: amount,
          debit: 0,
          balance: nextBalance,
          note: note ?? `Due collection for ${sale.invoiceNo}`,
        },
      });
    }

    return getSaleById(saleId, user, tx);
  });

export const createSaleTransaction = async (payload, user) => {
  if (!payload?.items?.length) {
    throw new ApiError(400, "At least one cart item is required");
  }

  const outletId = resolveScopedOutletId(user, payload.outletId);

  const groupedItems = payload.items.reduce((accumulator, item) => {
    const existing = accumulator.get(item.productId) ?? {
      ...item,
      quantity: 0,
    };
    existing.quantity += Number(item.quantity);
    accumulator.set(item.productId, existing);
    return accumulator;
  }, new Map());

  const result = await prisma.$transaction(async (tx) => {
    if (payload.accountId) {
      const account = await getAccessibleAccount(tx, payload.accountId, user);
      ensureAccountMatchesOutlet(account, outletId, "Payment");
    }

    const products = await tx.product.findMany({
      where: {
        id: {
          in: Array.from(groupedItems.keys()),
        },
      },
    });

    if (products.length !== groupedItems.size) {
      throw new ApiError(400, "One or more products are invalid");
    }

    const stockRows = await tx.productStock.findMany({
      where: {
        outletId,
        productId: {
          in: Array.from(groupedItems.keys()),
        },
      },
    });

    const stockMap = new Map(stockRows.map((row) => [row.productId, row]));
    const productMap = new Map(products.map((product) => [product.id, product]));

    let subTotal = 0;
    let totalTax = 0;
    const lineItems = [];

    for (const item of groupedItems.values()) {
      const product = productMap.get(item.productId);
      const stock = stockMap.get(item.productId);
      const quantity = Number(item.quantity);

      if (!stock || stock.quantity < quantity) {
        throw new ApiError(400, `Insufficient stock for ${product?.name ?? item.productId}`);
      }

      const unitPrice = toMoney(item.unitPrice || product.sellingPrice);
      const discountAmount = toMoney(item.discountAmount ?? 0);
      const taxableBase = unitPrice * quantity - discountAmount;
      const taxAmount = toMoney((taxableBase * Number(product.taxRate ?? 0)) / 100);
      const lineTotal = toMoney(taxableBase + taxAmount);

      subTotal += unitPrice * quantity;
      totalTax += taxAmount;

      lineItems.push({
        productId: product.id,
        quantity,
        unitPrice,
        discountAmount,
        taxAmount,
        lineTotal,
        productName: product.name,
      });
    }

    const grandTotal = toMoney(subTotal - Number(payload.discountAmount ?? 0) + totalTax);
    const paidAmount = toMoney(payload.paidAmount ?? 0);

    if (paidAmount > grandTotal) {
      throw new ApiError(400, "Paid amount cannot be greater than grand total");
    }

    const dueAmount = toMoney(grandTotal - paidAmount);
    const status = dueAmount > 0 ? (paidAmount > 0 ? "PARTIAL" : "DUE") : "COMPLETED";
    const invoiceNo = createInvoiceNo();

    const sale = await tx.sale.create({
      data: {
        outletId,
        customerId: payload.customerId ?? null,
        createdById: user.id,
        invoiceNo,
        status,
        subTotal,
        discountAmount: toMoney(payload.discountAmount ?? 0),
        taxAmount: totalTax,
        paidAmount,
        dueAmount,
        grandTotal,
        note: payload.note ?? null,
        items: {
          create: lineItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discountAmount: item.discountAmount,
            taxAmount: item.taxAmount,
            lineTotal: item.lineTotal,
          })),
        },
      },
      include: {
        items: true,
      },
    });

    for (const item of lineItems) {
      await tx.productStock.update({
        where: {
          outletId_productId: {
            outletId,
            productId: item.productId,
          },
        },
        data: {
          quantity: {
            decrement: item.quantity,
          },
        },
      });

      await tx.stockMovement.create({
        data: {
          outletId,
          productId: item.productId,
          userId: user.id,
          saleId: sale.id,
          movementType: "SALE",
          quantity: item.quantity,
          note: `Sale ${invoiceNo}`,
        },
      });
    }

    if (paidAmount > 0) {
      if (!payload.accountId) {
        throw new ApiError(400, "Payment account is required when taking a payment");
      }

      await tx.payment.create({
        data: {
          accountId: payload.accountId,
          saleId: sale.id,
          customerId: payload.customerId ?? null,
          referenceType: "SALE",
          direction: "IN",
          paymentMethod: payload.paymentMethod,
          amount: paidAmount,
          note: payload.note ?? null,
        },
      });

      await tx.account.update({
        where: { id: payload.accountId },
        data: {
          currentBalance: {
            increment: paidAmount,
          },
        },
      });
    }

    const salesAccount = await tx.account.findFirst({
      where: {
        code: "ACC-SALES-001",
      },
    });
    const receivableAccount = await tx.account.findFirst({
      where: {
        code: "ACC-AR-001",
      },
    });

    if (salesAccount) {
      await tx.journalEntry.create({
        data: {
          accountId: salesAccount.id,
          userId: user.id,
          referenceType: "SALE",
          referenceId: sale.id,
          description: `Sales revenue for ${invoiceNo}`,
          credit: grandTotal,
        },
      });
    }

    if (dueAmount > 0 && receivableAccount) {
      await tx.journalEntry.create({
        data: {
          accountId: receivableAccount.id,
          userId: user.id,
          referenceType: "SALE",
          referenceId: sale.id,
          description: `Accounts receivable for ${invoiceNo}`,
          debit: dueAmount,
        },
      });
    }

    if (payload.customerId) {
      const lastLedger = await tx.customerLedger.findFirst({
        where: { customerId: payload.customerId },
        orderBy: { createdAt: "desc" },
      });
      const customer = await tx.customer.findUnique({
        where: { id: payload.customerId },
      });
      const currentBalance = Number(lastLedger?.balance ?? customer?.openingDue ?? 0);
      const nextBalance = toMoney(currentBalance + dueAmount);

      if (grandTotal > 0 || paidAmount > 0) {
        await tx.customerLedger.create({
          data: {
            customerId: payload.customerId,
            saleId: sale.id,
            debit: grandTotal,
            credit: paidAmount,
            balance: nextBalance,
            note: `Sale ${invoiceNo}`,
          },
        });
      }
    }

    return getSaleById(sale.id, user, tx);
  });

  await Promise.all([
    queueNotification({
      outletId: result.outletId,
      userId: user.id,
      type: "NEW_SALE",
      title: "New sale completed",
      message: `${result.invoiceNo} completed for ${Number(result.grandTotal).toFixed(2)}.`,
      link: "/pos",
    }),
    sendSaleReceiptEmail(result.id),
  ]);

  const refreshedStocks = await prisma.productStock.findMany({
    where: {
      outletId: result.outletId,
      productId: { in: result.items.map((item) => item.productId) },
    },
    include: {
      outlet: true,
      product: true,
    },
  });

  const lowStockItems = refreshedStocks.filter(
    (stock) => stock.quantity <= Number(stock.product?.reorderLevel ?? 0),
  );

  if (lowStockItems.length > 0) {
    await Promise.all([
      ...lowStockItems.map((item) =>
        queueNotification({
          outletId: result.outletId,
          type: "LOW_STOCK",
          title: "Low stock alert",
          message: `${item.product.name} is now at ${item.quantity} units in ${item.outlet?.name}.`,
          link: "/inventory",
          metadata: {
            productId: item.productId,
            quantity: item.quantity,
            reorderLevel: item.product?.reorderLevel ?? 0,
          },
        }),
      ),
      sendLowStockAlertEmail({
        to: result.outlet?.email || user.email,
        outletName: result.outlet?.name ?? "Outlet",
        items: lowStockItems.map((item) => ({
          product: item.product.name,
          quantity: item.quantity,
          reorderLevel: item.product?.reorderLevel ?? 0,
        })),
      }),
    ]);
  }

  return result;
};
