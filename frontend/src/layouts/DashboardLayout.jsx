import { NavLink, Outlet } from "react-router-dom";
import { NotificationCenter } from "../components/common/NotificationCenter.jsx";
import { ThemeToggle } from "../components/common/ThemeToggle.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { canAccess, getRoleWorkspace } from "../utils/permissions.js";

const navigation = [
  { to: "/", label: "Dashboard", permission: "dashboard.view" },
  { to: "/users", label: "Users", permission: "users.view" },
  { to: "/pos", label: "POS", permission: "sales.manage" },
  { to: "/products", label: "Products", permission: "products.view" },
  { to: "/inventory", label: "Inventory", permission: "inventory.view" },
  { to: "/purchases", label: "Purchases", permission: "purchases.view" },
  { to: "/customers", label: "Customers", permission: "customers.view" },
  { to: "/suppliers", label: "Suppliers", permission: "suppliers.view" },
  { to: "/accounts", label: "Accounts", permission: "accounts.view" },
  { to: "/reports", label: "Reports", permission: "reports.view" },
  { to: "/outlets", label: "Outlets", permission: "outlets.view" },
];

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const visibleNavigation = navigation.filter((item) => canAccess(user, item.permission));
  const workspace = getRoleWorkspace(user);

  return (
    <div className="min-h-screen">
      <div className="mx-auto grid min-h-screen max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="rounded-[2rem] border border-white/40 bg-white/70 p-5 shadow-panel backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-amber-700 dark:text-amber-400">
              Retail POS
            </p>
            <h2 className="mt-3 text-2xl font-semibold">Control Center</h2>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-300">{workspace.label}</p>
          </div>

          <nav className="mt-8 space-y-2">
            {visibleNavigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `block rounded-2xl px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? "bg-ink text-white dark:bg-amber-500 dark:text-slate-950"
                      : "text-slate-700 hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/5"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="space-y-6 rounded-[2rem] border border-white/40 bg-white/50 p-6 shadow-panel backdrop-blur dark:border-slate-800 dark:bg-slate-950/40">
          <header className="flex flex-col gap-4 border-b border-slate-200/70 pb-6 dark:border-slate-800 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-300">Signed in as {user?.role}</p>
              <h1 className="text-2xl font-semibold">{user?.fullName}</h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-300">
                {workspace.description}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <NotificationCenter />
              <ThemeToggle />
              <button
                type="button"
                onClick={logout}
                className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 dark:bg-amber-500 dark:text-slate-950"
              >
                Logout
              </button>
            </div>
          </header>

          <Outlet />
        </main>
      </div>
    </div>
  );
}
