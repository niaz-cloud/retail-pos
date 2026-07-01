import { prisma } from "../prisma/client.js";
import { isSuperAdmin } from "../utils/accessScope.js";

const toAmount = (value) => Number(value ?? 0);

const getScopedWhere = (user) =>
  !isSuperAdmin(user) && user?.outletId
    ? {
        outletId: user.outletId,
      }
    : {};

export const getDashboardSnapshot = async (user) => {
  const outletWhere = getScopedWhere(user);
  const [sales, purchases, expenses, recentSales, productStocks] = await Promise.all([
    prisma.sale.findMany({
      where: outletWhere,
      select: {
        grandTotal: true,
        saleDate: true,
      },
      orderBy: { saleDate: "desc" },
    }),
    prisma.purchase.findMany({
      where: outletWhere,
      select: {
        grandTotal: true,
      },
    }),
    prisma.expense.findMany({
      where: outletWhere,
      select: {
        amount: true,
      },
    }),
    prisma.sale.findMany({
      where: outletWhere,
      take: 8,
      orderBy: { saleDate: "desc" },
      include: {
        outlet: true,
        customer: true,
      },
    }),
    prisma.productStock.findMany({
      where: outletWhere,
      include: {
        product: true,
      },
    }),
  ]);

  const totalSales = sales.reduce((sum, row) => sum + toAmount(row.grandTotal), 0);
  const totalPurchases = purchases.reduce((sum, row) => sum + toAmount(row.grandTotal), 0);
  const totalExpenses = expenses.reduce((sum, row) => sum + toAmount(row.amount), 0);
  const totalProfit = totalSales - totalPurchases - totalExpenses;
  const todayIso = new Date().toISOString().slice(0, 10);
  const todaySales = sales
    .filter((row) => row.saleDate.toISOString().slice(0, 10) === todayIso)
    .reduce((sum, row) => sum + toAmount(row.grandTotal), 0);

  const lowStockCount = productStocks.filter(
    (item) => item.quantity <= Number(item.product.reorderLevel ?? 0),
  ).length;

  const salesByDayMap = new Map();
  for (const row of sales) {
    const label = row.saleDate.toISOString().slice(0, 10);
    salesByDayMap.set(label, (salesByDayMap.get(label) ?? 0) + toAmount(row.grandTotal));
  }

  const salesByDay = Array.from(salesByDayMap.entries())
    .slice(-7)
    .map(([label, amount]) => ({
      label: label.slice(5),
      sales: amount,
    }));

  return {
    kpis: {
      totalSales,
      totalPurchases,
      totalExpenses,
      totalProfit,
      todaySales,
    },
    alerts: {
      lowStockCount,
    },
    charts: {
      salesByDay,
    },
    recentTransactions: recentSales.map((sale) => ({
      id: sale.invoiceNo,
      name: `${sale.outlet.name}${sale.customer ? ` / ${sale.customer.fullName}` : ""}`,
      amount: toAmount(sale.grandTotal),
      date: sale.saleDate,
    })),
  };
};
