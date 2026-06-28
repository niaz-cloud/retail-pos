import { useAuth } from "../../hooks/useAuth.js";

export function ThemeToggle() {
  const { theme, toggleTheme } = useAuth();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium transition hover:bg-white/70 dark:border-slate-700 dark:hover:bg-slate-900/60"
    >
      {theme === "light" ? "Dark mode" : "Light mode"}
    </button>
  );
}
