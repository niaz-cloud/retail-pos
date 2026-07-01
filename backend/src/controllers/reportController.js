import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  getBalanceSheet,
  getCategoryProfitReport,
  getCustomerDueReport,
  getExpenseReport,
  getMonthlySalesReport,
  getProductProfitReport,
  getProfitLossStatement,
  getProfitReport,
  getSalesReport,
  getStockReport,
  getSupplierDueReport,
} from "../services/reportService.js";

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
export const getProfit = buildReportHandler(getProfitReport);
export const getExpenses = buildReportHandler(getExpenseReport);
export const getCustomerDues = buildReportHandler(getCustomerDueReport);
export const getSupplierDues = buildReportHandler(getSupplierDueReport);
export const getProductProfit = buildReportHandler(getProductProfitReport);
export const getCategoryProfit = buildReportHandler(getCategoryProfitReport);
export const getStock = buildReportHandler(getStockReport);
export const getProfitLoss = buildReportHandler(getProfitLossStatement);
export const getBalanceSheetReport = buildReportHandler(getBalanceSheet);

export const getPdfExport = asyncHandler(async (req, res) => {
  const report = await getSalesReport({ query: req.query, user: req.user });
  const rows = report.rows
    .map(
      (row) => `
        <tr>
          <td>${row.invoiceNo}</td>
          <td>${new Date(row.date).toLocaleString()}</td>
          <td>${row.outlet}</td>
          <td>${row.customer}</td>
          <td>${row.status}</td>
          <td>${row.grandTotal.toFixed(2)}</td>
        </tr>`,
    )
    .join("");

  const html = `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <title>Sales Report Export</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; }
        h1 { margin-bottom: 8px; }
        p { color: #555; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ccc; padding: 8px; text-align: left; font-size: 12px; }
        th { background: #f3f3f3; }
      </style>
    </head>
    <body>
      <h1>Sales Report</h1>
      <p>Generated at ${new Date().toLocaleString()}</p>
      <table>
        <thead>
          <tr>
            <th>Invoice</th>
            <th>Date</th>
            <th>Outlet</th>
            <th>Customer</th>
            <th>Status</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </body>
  </html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Content-Disposition", 'inline; filename="sales-report.html"');
  res.send(html);
});

export const getExcelExport = asyncHandler(async (req, res) => {
  const report = await getStockReport({ query: req.query, user: req.user });
  const headers = ["Outlet", "Product", "SKU", "Category", "Brand", "Quantity", "Reorder Level", "Low Stock"];
  const rows = report.rows.map((row) =>
    [
      row.outlet,
      row.product,
      row.sku,
      row.category,
      row.brand,
      row.quantity,
      row.reorderLevel,
      row.lowStock ? "Yes" : "No",
    ]
      .map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`)
      .join(","),
  );

  const csv = [headers.join(","), ...rows].join("\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="stock-report.csv"');
  res.send(csv);
});
