import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="rounded-[2rem] border border-white/50 bg-white/70 p-10 text-center shadow-panel backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
        <h1 className="text-4xl font-semibold">Page not found</h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          The page you requested does not exist.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
