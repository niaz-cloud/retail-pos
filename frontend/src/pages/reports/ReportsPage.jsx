import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LoadingSpinner } from "../../components/common/LoadingSpinner.jsx";
import { PageHeader } from "../../components/common/PageHeader.jsx";
import { api } from "../../services/api.js";
import { getApiErrorMessage } from "../../utils/apiError.js";
import { formatCurrency } from "../../utils/format.js";
import { exportReport } from "../../utils/reportExport.js";

const exportTypeMap = {
  "sales/daily": "sales",
  "sales/monthly": "sales",
  purchases: "purchase",
  profit: "profit",
  expenses: "expense",
  "customer-dues": "sales",
  "supplier-dues": "purchase",
  "product-profit": "profit",
  "category-profit": "profit",
  stock: "stock",
  "profit-loss": "profit-loss",
  "balance-sheet": "balance-sheet",
};

export function ReportsPage() {
  const [reportType, setReportType] = useState("sales/daily");
  const [exportError, setExportError] = useState("");
  const endpoint = `/reports/${reportType}`;

  const { data, isLoading } = useQuery({
    queryKey: ["report", reportType],
    queryFn: async () => (await api.get(endpoint)).data,
    retry: false,
  });

  if (isLoading) return <LoadingSpinner />;
  if (!data) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
        Reporting data is unavailable. Start the backend and seed the database to use this module.
      </div>
    );
  }

  const rows =
    data.data.rows ??
    (reportType === "profit-loss"
      ? [
          { section: "Income", ...data.data.income },
          { section: "Expenses", ...data.data.expenses },
          { section: "Summary", netProfit: data.data.netProfit },
        ]
      : reportType === "balance-sheet"
        ? [
            ...(data.data.assets ?? []).map((item) => ({ section: "Assets", ...item })),
            ...(data.data.liabilities ?? []).map((item) => ({ section: "Liabilities", ...item })),
            ...(data.data.equity ?? []).map((item) => ({ section: "Equity", ...item })),
          ]
        : []);
  const totals =
    data.data.totals ??
    (reportType === "profit-loss"
      ? { netProfit: data.data.netProfit }
      : reportType === "balance-sheet"
        ? data.data.totals ?? {}
        : {});

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Daily, monthly, custom-range, profit, expense, due, category, product, and stock reporting with export support."
      />
      <div className="space-y-6 rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-col gap-4 md:flex-row">
          <select
            value={reportType}
            onChange={(event) => setReportType(event.target.value)}
            className="rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
          >
            <option value="sales/daily">Daily Sales</option>
            <option value="sales/monthly">Monthly Sales</option>
            <option value="purchases">Purchase Report</option>
            <option value="profit">Profit Report</option>
            <option value="expenses">Expense Report</option>
            <option value="customer-dues">Customer Dues</option>
            <option value="supplier-dues">Supplier Dues</option>
            <option value="product-profit">Product Profit</option>
            <option value="category-profit">Category Profit</option>
            <option value="stock">Stock Report</option>
            <option value="profit-loss">Profit & Loss</option>
            <option value="balance-sheet">Balance Sheet</option>
          </select>
          <button
            type="button"
            onClick={async () => {
              try {
                setExportError("");
                await exportReport("pdf", exportTypeMap[reportType] ?? "sales");
              } catch (error) {
                setExportError(getApiErrorMessage(error, "Unable to export the PDF report."));
              }
            }}
            className="rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
          >
            Export PDF
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                setExportError("");
                await exportReport("excel", exportTypeMap[reportType] ?? "stock");
              } catch (error) {
                setExportError(getApiErrorMessage(error, "Unable to export the Excel report."));
              }
            }}
            className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-semibold dark:border-slate-700"
          >
            Export Excel
          </button>
        </div>

        {exportError ? (
          <p className="text-sm text-red-700 dark:text-red-300">{exportError}</p>
        ) : null}

        <div className="grid gap-4 md:grid-cols-3">
          {Object.entries(totals).map(([key, value]) => (
            <div key={key} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
              <p className="text-sm text-slate-500 dark:text-slate-300">{key}</p>
              <p className="mt-2 text-2xl font-semibold">
                {typeof value === "number" ? formatCurrency(value) : String(value)}
              </p>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          {rows.map((row, index) => (
            <div key={row.id ?? row.invoiceNo ?? row.productId ?? row.category ?? index} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
              <pre className="overflow-x-auto whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">
                {JSON.stringify(row, null, 2)}
              </pre>
            </div>
          ))}
          {rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-300">
              No rows available for this report yet.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
