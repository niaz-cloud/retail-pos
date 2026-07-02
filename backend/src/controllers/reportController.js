import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  getBalanceSheet,
  getCategoryProfitReport,
  getCustomerDueReport,
  getExpenseReport,
  getMonthlySalesReport,
  getPurchaseReport,
  getProductProfitReport,
  getProfitLossStatement,
  getProfitReport,
  getSalesReport,
  getStockReport,
  getSupplierDueReport,
} from "../services/reportService.js";
import { buildPdfBuffer, buildWorkbookBuffer } from "../services/reportExportService.js";

export const getDailySalesReport = asyncHandler(async (req, res) => {
  const report = await getSalesReport({
    query: req.query,
    user: req.user,
  });

  res.json(
    apiResponse({
      data: report,
    }),
  );
});

const buildReportHandler = (service) =>
  asyncHandler(async (req, res) => {
    const report = await service({ query: req.query, user: req.user });
    res.json(apiResponse({ data: report }));
  });

export const getMonthlySales = buildReportHandler(getMonthlySalesReport);
export const getCustomSales = buildReportHandler(getSalesReport);
export const getPurchases = buildReportHandler(getPurchaseReport);
export const getProfit = buildReportHandler(getProfitReport);
export const getExpenses = buildReportHandler(getExpenseReport);
export const getCustomerDues = buildReportHandler(getCustomerDueReport);
export const getSupplierDues = buildReportHandler(getSupplierDueReport);
export const getProductProfit = buildReportHandler(getProductProfitReport);
export const getCategoryProfit = buildReportHandler(getCategoryProfitReport);
export const getStock = buildReportHandler(getStockReport);
export const getProfitLoss = buildReportHandler(getProfitLossStatement);
export const getBalanceSheetReport = buildReportHandler(getBalanceSheet);

const reportDefinitions = {
  sales: {
    title: "Sales Report",
    subtitle: "Daily and date-range sales summary",
    columns: [
      { key: "invoiceNo", label: "Invoice" },
      { key: "date", label: "Date" },
      { key: "outlet", label: "Outlet" },
      { key: "customer", label: "Customer" },
      { key: "status", label: "Status" },
      { key: "grandTotal", label: "Grand Total" },
    ],
    loader: getSalesReport,
    filenameBase: "sales-report",
  },
  purchase: {
    title: "Purchase Report",
    subtitle: "Purchasing summary by supplier and outlet",
    columns: [
      { key: "referenceNo", label: "Reference" },
      { key: "date", label: "Date" },
      { key: "outlet", label: "Outlet" },
      { key: "supplier", label: "Supplier" },
      { key: "status", label: "Status" },
      { key: "grandTotal", label: "Grand Total" },
    ],
    loader: getPurchaseReport,
    filenameBase: "purchase-report",
  },
  expense: {
    title: "Expense Report",
    subtitle: "Operational expense register",
    columns: [
      { key: "date", label: "Date" },
      { key: "title", label: "Title" },
      { key: "category", label: "Category" },
      { key: "outlet", label: "Outlet" },
      { key: "account", label: "Account" },
      { key: "amount", label: "Amount" },
    ],
    loader: getExpenseReport,
    filenameBase: "expense-report",
  },
  stock: {
    title: "Stock Report",
    subtitle: "Inventory position and low stock flags",
    columns: [
      { key: "outlet", label: "Outlet" },
      { key: "product", label: "Product" },
      { key: "sku", label: "SKU" },
      { key: "category", label: "Category" },
      { key: "brand", label: "Brand" },
      { key: "quantity", label: "Quantity" },
      { key: "reorderLevel", label: "Reorder" },
      { key: "lowStock", label: "Low Stock" },
    ],
    loader: getStockReport,
    filenameBase: "stock-report",
  },
  profit: {
    title: "Profit Report",
    subtitle: "Revenue, cost, and profit breakdown",
    columns: [
      { key: "invoiceNo", label: "Invoice" },
      { key: "date", label: "Date" },
      { key: "revenue", label: "Revenue" },
      { key: "cost", label: "Cost" },
      { key: "profit", label: "Profit" },
    ],
    loader: getProfitReport,
    filenameBase: "profit-report",
  },
};

const balanceSheetToRows = (report) => [
  ...report.assets.map((item) => ({ section: "Assets", name: item.name, type: item.type, balance: item.currentBalance })),
  ...report.liabilities.map((item) => ({
    section: "Liabilities",
    name: item.name,
    type: item.type,
    balance: item.currentBalance,
  })),
  ...report.equity.map((item) => ({ section: "Equity", name: item.name, type: item.type, balance: item.currentBalance })),
];

const resolveReportExport = async (reportType, query, user) => {
  if (reportType === "profit-loss") {
    const report = await getProfitLossStatement({ query, user });
    return {
      title: "Profit & Loss Statement",
      subtitle: "Income, expense, and net profit snapshot",
      filenameBase: "profit-loss",
      columns: [
        { key: "section", label: "Section" },
        { key: "label", label: "Label" },
        { key: "amount", label: "Amount" },
      ],
      rows: [
        { section: "Income", label: "Sales Revenue", amount: report.income.salesRevenue },
        { section: "Income", label: "Other Income", amount: report.income.otherIncome },
        { section: "Income", label: "Total Income", amount: report.income.totalIncome },
        { section: "Expenses", label: "Cost of Goods Sold", amount: report.expenses.costOfGoodsSold },
        { section: "Expenses", label: "Operating Expenses", amount: report.expenses.operatingExpenses },
        { section: "Expenses", label: "Total Expenses", amount: report.expenses.totalExpenses },
        { section: "Result", label: "Net Profit", amount: report.netProfit },
      ],
      totals: { netProfit: report.netProfit },
    };
  }

  if (reportType === "balance-sheet") {
    const report = await getBalanceSheet({ query, user });
    return {
      title: "Balance Sheet",
      subtitle: "Assets, liabilities, and equity balances",
      filenameBase: "balance-sheet",
      columns: [
        { key: "section", label: "Section" },
        { key: "name", label: "Account" },
        { key: "type", label: "Type" },
        { key: "balance", label: "Balance" },
      ],
      rows: balanceSheetToRows(report),
      totals: report.totals,
    };
  }

  const definition = reportDefinitions[reportType] ?? reportDefinitions.sales;
  const report = await definition.loader({ query, user });

  return {
    title: definition.title,
    subtitle: definition.subtitle,
    filenameBase: definition.filenameBase,
    columns: definition.columns,
    rows: report.rows ?? [],
    totals: report.totals ?? {},
  };
};

export const getPdfExport = asyncHandler(async (req, res) => {
  const reportType = req.query.reportType ?? "sales";
  const payload = await resolveReportExport(reportType, req.query, req.user);
  const buffer = await buildPdfBuffer(payload);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${payload.filenameBase}.pdf"`);
  res.send(buffer);
});

export const getExcelExport = asyncHandler(async (req, res) => {
  const reportType = req.query.reportType ?? "stock";
  const payload = await resolveReportExport(reportType, req.query, req.user);
  const buffer = await buildWorkbookBuffer({
    sheetName: payload.title.slice(0, 31),
    columns: payload.columns,
    rows: payload.rows,
    totals: payload.totals,
  });

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
  res.setHeader("Content-Disposition", `attachment; filename="${payload.filenameBase}.xlsx"`);
  res.send(Buffer.from(buffer));
});
