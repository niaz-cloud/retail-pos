import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/common/PageHeader.jsx";
import { LoadingSpinner } from "../../components/common/LoadingSpinner.jsx";
import { StatCard } from "../../components/common/StatCard.jsx";
import { SalesOverviewChart } from "../../components/charts/SalesOverviewChart.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { api } from "../../services/api.js";
import { formatCurrency } from "../../utils/format.js";
import { canAccess, getRoleWorkspace } from "../../utils/permissions.js";

export function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const response = await api.get("/dashboard");
      return response.data.data;
    },
    retry: false,
  });

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!data) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
        Dashboard data is unavailable. Start the backend and sign in with the seeded account to see live metrics.
      </div>
    );
  }

  const chartData = data.charts?.salesByDay?.length
    ? data.charts.salesByDay
    : [{ label: "No data", sales: 0 }];
  const recentTransactions = data.recentTransactions ?? [];
  const workspace = getRoleWorkspace(user);
  const quickActions = [
    { label: "Open POS", to: "/pos", permission: "sales.manage" },
    { label: "View Inventory", to: "/inventory", permission: "inventory.view" },
    { label: "Open Reports", to: "/reports", permission: "reports.view" },
    { label: "Manage Customers", to: "/customers", permission: "customers.view" },
    { label: "Review Purchases", to: "/purchases", permission: "purchases.view" },
  ].filter((item) => canAccess(user, item.permission));
  const pageTitle = user?.role === "Cashier" ? "Cashier Dashboard" : `${user?.role ?? "Executive"} Dashboard`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle}
        description={workspace.description}
      />

      <section className="rounded-3xl border border-white/40 bg-white/70 p-5 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-amber-700 dark:text-amber-400">
              {workspace.label}
            </p>
            <h2 className="mt-2 text-xl font-semibold">Recommended actions for this role</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {quickActions.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total Sales" value={formatCurrency(data?.kpis?.totalSales)} tone="amber" />
        <StatCard
          label="Total Purchases"
          value={formatCurrency(data?.kpis?.totalPurchases)}
          tone="slate"
        />
        <StatCard
          label="Total Expenses"
          value={formatCurrency(data?.kpis?.totalExpenses)}
          tone="orange"
        />
        <StatCard label="Total Profit" value={formatCurrency(data?.kpis?.totalProfit)} tone="green" />
        <StatCard label="Today's Sales" value={formatCurrency(data?.kpis?.todaySales)} tone="amber" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <SalesOverviewChart data={chartData} />

        <div className="rounded-3xl border border-white/40 bg-white/70 p-5 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Recent Transactions</h2>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
              Low stock {data?.alerts?.lowStockCount ?? 0}
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {recentTransactions.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800"
              >
                <p className="text-sm text-slate-500 dark:text-slate-300">{item.id}</p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <p className="font-medium">{item.name}</p>
                  <p className="font-semibold">{formatCurrency(item.amount)}</p>
                </div>
              </div>
            ))}
            {recentTransactions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-300">
                No transactions yet. Complete a sale to populate this view.
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
