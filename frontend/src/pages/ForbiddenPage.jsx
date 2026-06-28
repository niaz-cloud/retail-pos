import { Link } from "react-router-dom";

export function ForbiddenPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-2xl rounded-[2rem] border border-white/50 bg-white/70 p-10 text-center shadow-panel backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
        <p className="text-sm uppercase tracking-[0.35em] text-red-600 dark:text-red-300">Access denied</p>
        <h1 className="mt-4 text-4xl font-semibold">You do not have permission to open this page.</h1>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          Sign in with a role that has access to this module or return to the dashboard.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
          >
            Go to dashboard
          </Link>
          <Link
            to="/login"
            className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-semibold dark:border-slate-700"
          >
            Switch account
          </Link>
        </div>
      </div>
    </div>
  );
}
