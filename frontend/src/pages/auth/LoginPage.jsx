import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { getApiErrorMessage } from "../../utils/apiError.js";
import { getDefaultRoute } from "../../utils/permissions.js";

const demoAccounts = [
  {
    role: "Super Admin",
    email: "superadmin@retailpos.local",
    password: "Admin@123",
    description: "Full system control across outlets, users, accounts, and reports.",
  },
  {
    role: "Admin",
    email: "admin@retailpos.local",
    password: "Admin@123",
    description: "Daily operations, inventory, suppliers, customers, purchasing, and reporting.",
  },
  {
    role: "Manager",
    email: "manager@retailpos.local",
    password: "Admin@123",
    description: "Read-only operational oversight for stock, purchasing activity, and management reports.",
  },
  {
    role: "Cashier",
    email: "cashier@retailpos.local",
    password: "Admin@123",
    description: "Fast checkout workspace for POS, product lookup, and customer search.",
  },
];

export function LoginPage() {
  const { authError, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "superadmin@retailpos.local",
    password: "Admin@123",
  });
  const [submitError, setSubmitError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setSubmitError("");
      const nextUser = await login(form);
      navigate(getDefaultRoute(nextUser));
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, "Unable to sign in."));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/50 bg-white/70 shadow-panel backdrop-blur dark:border-slate-800 dark:bg-slate-900/70 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="hidden bg-ink p-10 text-white lg:block">
          <p className="text-sm uppercase tracking-[0.35em] text-amber-300">Retail POS</p>
          <h1 className="mt-5 text-5xl font-semibold leading-tight">
            Smart operations for stores, outlets, and finance teams.
          </h1>
          <p className="mt-6 max-w-lg text-base text-slate-300">
            Manage sales, inventory, purchasing, accounting, and multi-branch reporting from one place.
          </p>
        </section>

        <section className="p-8 md:p-10">
          <h2 className="text-3xl font-semibold">Login</h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
            Sign in with your backend account to access the retail operations dashboard.
          </p>

          <div className="mt-6 grid gap-3">
            {demoAccounts.map((account) => (
              <button
                key={account.role}
                type="button"
                onClick={() =>
                  setForm({
                    email: account.email,
                    password: account.password,
                  })
                }
                className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-left transition hover:border-amber-500 hover:bg-amber-50 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-amber-500/40 dark:hover:bg-amber-500/10"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold">{account.role}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-300">{account.email}</span>
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{account.description}</p>
              </button>
            ))}
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <label className="block">
              <span className="mb-2 block text-sm font-medium">Email</span>
              <input
                className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 outline-none ring-0 transition focus:border-amber-600 dark:border-slate-700 dark:bg-slate-950/50"
                value={form.email}
                type="email"
                autoComplete="username"
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium">Password</span>
              <input
                type="password"
                autoComplete="current-password"
                className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 outline-none ring-0 transition focus:border-amber-600 dark:border-slate-700 dark:bg-slate-950/50"
                value={form.password}
                onChange={(event) =>
                  setForm((current) => ({ ...current, password: event.target.value }))
                }
              />
            </label>

            <button
              type="submit"
              className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 dark:bg-amber-500 dark:text-slate-950"
            >
              Sign in
            </button>

            {submitError || authError ? (
              <p className="text-sm text-red-700 dark:text-red-300">{submitError || authError}</p>
            ) : null}
          </form>
        </section>
      </div>
    </div>
  );
}
