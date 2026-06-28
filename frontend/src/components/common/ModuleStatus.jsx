export function ModuleStatus({ title = "Module unavailable", message }) {
  return (
    <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
      <p className="font-semibold">{title}</p>
      <p className="mt-2">{message}</p>
    </div>
  );
}
