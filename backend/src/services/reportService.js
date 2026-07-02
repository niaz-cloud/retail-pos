import { prisma } from "../prisma/client.js";
import { isSuperAdmin, scopeQueryToOutlet } from "../utils/accessScope.js";

const toAmount = (value) => Number(value ?? 0);

const getScopedQuery = (query, user) => scopeQueryToOutlet(query, user);

const buildSaleWhere = (query) => {
  const where = {};

  if (query.outletId) where.outletId = query.outletId;
  if (query.customerId) where.customerId = query.customerId;
  if (query.dateFrom || query.dateTo) {
    where.saleDate = {};
    if (query.dateFrom) where.saleDate.gte = new Date(query.dateFrom);
    if (query.dateTo) where.saleDate.lte = new Date(`${query.dateTo}T23:59:59.999Z`);
  }

  return where;
};

const buildExpenseWhere = (query) => {
  const where = {};

  if (query.outletId) where.outletId = query.outletId;
  if (query.dateFrom || query.dateTo) {
    where.expenseDate = {};
    if (query.dateFrom) where.expenseDate.gte = new Date(query.dateFrom);
    if (query.dateTo) where.expenseDate.lte = new Date(`${query.dateTo}T23:59:59.999Z`);
  }

  return where;
};

const buildIncomeWhere = (query) => {
  const where = {};

  if (query.outletId) where.outletId = query.outletId;
  if (query.dateFrom || query.dateTo) {
    where.incomeDate = {};
    if (query.dateFrom) where.incomeDate.gte = new Date(query.dateFrom);
    if (query.dateTo) where.incomeDate.lte = new Date(`${query.dateTo}T23:59:59.999Z`);
  }

  return where;
};

const getSalesBase = async (query) =>
  prisma.sale.findMany({
    where: buildSaleWhere(query),
    include: {
      outlet: true,
      customer: true,
      items: {
        include: {
          product: {
            include: {
              category: true,
            },
          },
        },
      },
    },
    orderBy: { saleDate: "desc" },
  });

const getPurchasesBase = async (query) =>
  prisma.purchase.findMany({
    where: {
      ...(query.outletId ? { outletId: query.outletId } : {}),
      ...(query.supplierId ? { supplierId: query.supplierId } : {}),
      ...(query.dateFrom || query.dateTo
        ? {
            purchaseDate: {
              ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
              ...(query.dateTo ? { lte: new Date(`${query.dateTo}T23:59:59.999Z`) } : {}),
            },
          }
        : {}),
    },
    include: {
      outlet: true,
      supplier: true,
      items: {
        include: {
          product: true,
        },
      },
    },
    orderBy: { purchaseDate: "desc" },
  });

const summarizeSales = (sales) => ({
  sales: sales.reduce((sum, sale) => sum + toAmount(sale.grandTotal), 0),
  paid: sales.reduce((sum, sale) => sum + toAmount(sale.paidAmount), 0),
  due: sales.reduce((sum, sale) => sum + toAmount(sale.dueAmount), 0),
  profit: sales.reduce((sum, sale) => {
    const revenue = toAmount(sale.grandTotal);
    const cost = sale.items.reduce(
      (itemSum, item) => itemSum + toAmount(item.product.purchasePrice) * Number(item.quantity),
      0,
    );
    return sum + (revenue - cost);
  }, 0),
});

export const getSalesReport = async ({ query, user }) => {
  const sales = await getSalesBase(getScopedQuery(query, user));

  return {
    rows: sales.map((sale) => ({
      id: sale.id,
      invoiceNo: sale.invoiceNo,
      date: sale.saleDate,
      outlet: sale.outlet?.name,
      customer: sale.customer?.fullName ?? "Walk-in Customer",
      status: sale.status,
      grandTotal: toAmount(sale.grandTotal),
      paidAmount: toAmount(sale.paidAmount),
      dueAmount: toAmount(sale.dueAmount),
    })),
    totals: summarizeSales(sales),
  };
};

export const getMonthlySalesReport = async ({ query, user }) => {
  const sales = await getSalesBase(getScopedQuery(query, user));
  const monthMap = new Map();

  for (const sale of sales) {
    const key = sale.saleDate.toISOString().slice(0, 7);
    const current = monthMap.get(key) ?? { month: key, sales: 0, paid: 0, due: 0 };
    current.sales += toAmount(sale.grandTotal);
    current.paid += toAmount(sale.paidAmount);
    current.due += toAmount(sale.dueAmount);
    monthMap.set(key, current);
  }

  const rows = Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month));

  return {
    rows,
    totals: {
      sales: rows.reduce((sum, row) => sum + row.sales, 0),
      paid: rows.reduce((sum, row) => sum + row.paid, 0),
      due: rows.reduce((sum, row) => sum + row.due, 0),
    },
  };
};

export const getPurchaseReport = async ({ query, user }) => {
  const purchases = await getPurchasesBase(getScopedQuery(query, user));

  return {
    rows: purchases.map((purchase) => ({
      id: purchase.id,
      referenceNo: purchase.referenceNo,
      date: purchase.purchaseDate,
      outlet: purchase.outlet?.name,
      supplier: purchase.supplier?.companyName,
      status: purchase.status,
      grandTotal: toAmount(purchase.grandTotal),
      paidAmount: toAmount(purchase.paidAmount),
      dueAmount: toAmount(purchase.dueAmount),
      itemCount: purchase.items.length,
    })),
    totals: {
      grandTotal: purchases.reduce((sum, row) => sum + toAmount(row.grandTotal), 0),
      paidAmount: purchases.reduce((sum, row) => sum + toAmount(row.paidAmount), 0),
      dueAmount: purchases.reduce((sum, row) => sum + toAmount(row.dueAmount), 0),
    },
  };
};

export const getProfitReport = async ({ query, user }) => {
  const scopedQuery = getScopedQuery(query, user);
  const sales = await getSalesBase(scopedQuery);
  const expenses = await prisma.expense.findMany({
    where: buildExpenseWhere(scopedQuery),
  });

  const salesSummary = summarizeSales(sales);
  const totalExpenses = expenses.reduce((sum, expense) => sum + toAmount(expense.amount), 0);

  return {
    rows: sales.map((sale) => {
      const cost = sale.items.reduce(
        (sum, item) => sum + toAmount(item.product.purchasePrice) * Number(item.quantity),
        0,
      );

      return {
        invoiceNo: sale.invoiceNo,
        date: sale.saleDate,
        revenue: toAmount(sale.grandTotal),
        cost,
        profit: toAmount(sale.grandTotal) - cost,
      };
    }),
    totals: {
      revenue: salesSummary.sales,
      grossProfit: salesSummary.profit,
      expenses: totalExpenses,
      netProfit: salesSummary.profit - totalExpenses,
    },
  };
};

export const getExpenseReport = async ({ query, user }) => {
  const expenses = await prisma.expense.findMany({
    where: buildExpenseWhere(getScopedQuery(query, user)),
    include: {
      outlet: true,
      account: true,
    },
    orderBy: { expenseDate: "desc" },
  });

  return {
    rows: expenses.map((expense) => ({
      id: expense.id,
      date: expense.expenseDate,
      title: expense.title,
      category: expense.category,
      outlet: expense.outlet?.name,
      account: expense.account?.name,
      amount: toAmount(expense.amount),
    })),
    totals: {
      amount: expenses.reduce((sum, expense) => sum + toAmount(expense.amount), 0),
    },
  };
};

export const getCustomerDueReport = async ({ user }) => {
  const where = !isSuperAdmin(user) && user?.outletId
    ? {
        sales: {
          some: {
            outletId: user.outletId,
          },
        },
      }
    : {};

  const customers = await prisma.customer.findMany({
    where,
    include: {
      ledgers: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  const rows = customers
    .map((customer) => ({
      id: customer.id,
      fullName: customer.fullName,
      phone: customer.phone,
      dueAmount: toAmount(customer.ledgers[0]?.balance ?? customer.openingDue),
    }))
    .filter((customer) => customer.dueAmount > 0);

  return {
    rows,
    totals: {
      due: rows.reduce((sum, customer) => sum + customer.dueAmount, 0),
    },
  };
};

export const getSupplierDueReport = async ({ user }) => {
  const where = !isSuperAdmin(user) && user?.outletId
    ? {
        purchases: {
          some: {
            outletId: user.outletId,
          },
        },
      }
    : {};

  const suppliers = await prisma.supplier.findMany({
    where,
    include: {
      ledgers: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  const rows = suppliers
    .map((supplier) => ({
      id: supplier.id,
      companyName: supplier.companyName,
      phone: supplier.phone,
      dueAmount: toAmount(supplier.ledgers[0]?.balance ?? supplier.openingDue),
    }))
    .filter((supplier) => supplier.dueAmount > 0);

  return {
    rows,
    totals: {
      due: rows.reduce((sum, supplier) => sum + supplier.dueAmount, 0),
    },
  };
};

export const getProductProfitReport = async ({ query, user }) => {
  const sales = await getSalesBase(getScopedQuery(query, user));
  const productMap = new Map();

  for (const sale of sales) {
    for (const item of sale.items) {
      const key = item.productId;
      const current = productMap.get(key) ?? {
        productId: item.productId,
        productName: item.product.name,
        sku: item.product.sku,
        quantity: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
      };

      const quantity = Number(item.quantity);
      const revenue = toAmount(item.lineTotal);
      const cost = toAmount(item.product.purchasePrice) * quantity;

      current.quantity += quantity;
      current.revenue += revenue;
      current.cost += cost;
      current.profit += revenue - cost;
      productMap.set(key, current);
    }
  }

  const rows = Array.from(productMap.values()).sort((a, b) => b.profit - a.profit);

  return {
    rows,
    totals: {
      revenue: rows.reduce((sum, row) => sum + row.revenue, 0),
      cost: rows.reduce((sum, row) => sum + row.cost, 0),
      profit: rows.reduce((sum, row) => sum + row.profit, 0),
    },
  };
};

export const getCategoryProfitReport = async ({ query, user }) => {
  const sales = await getSalesBase(getScopedQuery(query, user));
  const categoryMap = new Map();

  for (const sale of sales) {
    for (const item of sale.items) {
      const categoryName = item.product.category?.name ?? "Uncategorized";
      const current = categoryMap.get(categoryName) ?? {
        category: categoryName,
        revenue: 0,
        cost: 0,
        profit: 0,
      };

      const revenue = toAmount(item.lineTotal);
      const cost = toAmount(item.product.purchasePrice) * Number(item.quantity);

      current.revenue += revenue;
      current.cost += cost;
      current.profit += revenue - cost;
      categoryMap.set(categoryName, current);
    }
  }

  const rows = Array.from(categoryMap.values()).sort((a, b) => b.profit - a.profit);

  return {
    rows,
    totals: {
      revenue: rows.reduce((sum, row) => sum + row.revenue, 0),
      cost: rows.reduce((sum, row) => sum + row.cost, 0),
      profit: rows.reduce((sum, row) => sum + row.profit, 0),
    },
  };
};

export const getStockReport = async ({ query, user }) => {
  const scopedQuery = getScopedQuery(query, user);
  const rows = await prisma.productStock.findMany({
    where: scopedQuery.outletId ? { outletId: scopedQuery.outletId } : {},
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

  return {
    rows: rows.map((row) => ({
      id: row.id,
      outlet: row.outlet?.name,
      product: row.product?.name,
      sku: row.product?.sku,
      category: row.product?.category?.name,
      brand: row.product?.brand?.name,
      quantity: row.quantity,
      reorderLevel: row.product?.reorderLevel ?? 0,
      lowStock: row.quantity <= Number(row.product?.reorderLevel ?? 0),
    })),
    totals: {
      quantity: rows.reduce((sum, row) => sum + Number(row.quantity), 0),
      lowStockItems: rows.filter((row) => row.quantity <= Number(row.product?.reorderLevel ?? 0)).length,
    },
  };
};

export const getProfitLossStatement = async ({ query, user }) => {
  const scopedQuery = getScopedQuery(query, user);
  const profitReport = await getProfitReport({ query: scopedQuery, user });
  const incomeRows = await prisma.income.findMany({
    where: buildIncomeWhere(scopedQuery),
  });

  const otherIncome = incomeRows.reduce((sum, row) => sum + toAmount(row.amount), 0);

  return {
    income: {
      salesRevenue: profitReport.totals.revenue,
      otherIncome,
      totalIncome: profitReport.totals.revenue + otherIncome,
    },
    expenses: {
      costOfGoodsSold: profitReport.totals.revenue - profitReport.totals.grossProfit,
      operatingExpenses: profitReport.totals.expenses,
      totalExpenses:
        profitReport.totals.revenue - profitReport.totals.grossProfit + profitReport.totals.expenses,
    },
    netProfit: profitReport.totals.netProfit + otherIncome,
  };
};

export const getBalanceSheet = async ({ query, user }) => {
  const scopedQuery = getScopedQuery(query, user);
  const accounts = await prisma.account.findMany({
    where: scopedQuery.outletId
      ? { outletId: scopedQuery.outletId }
      : !isSuperAdmin(user) && user?.outletId
        ? { OR: [{ outletId: user.outletId }, { outletId: null }] }
        : {},
    orderBy: { type: "asc" },
  });

  const assets = accounts.filter((account) =>
    ["CASH", "BANK", "MOBILE_BANKING", "ASSET"].includes(account.type),
  );
  const liabilities = accounts.filter((account) => account.type === "LIABILITY");
  const equity = accounts.filter((account) => account.type === "EQUITY");

  return {
    assets,
    liabilities,
    equity,
    totals: {
      assets: assets.reduce((sum, account) => sum + toAmount(account.currentBalance), 0),
      liabilities: liabilities.reduce((sum, account) => sum + toAmount(account.currentBalance), 0),
      equity: equity.reduce((sum, account) => sum + toAmount(account.currentBalance), 0),
    },
  };
};

export const getExportPayload = async ({ type, query, user }) => {
  const sourceMap = {
    pdf: await getSalesReport({ query, user }),
    excel: await getStockReport({ query, user }),
  };

  return {
    format: type,
    generatedAt: new Date(),
    payload: sourceMap[type] ?? {},
  };
};
