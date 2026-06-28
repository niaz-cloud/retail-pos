export function StatCard({ label, value, tone = "amber" }) {
  const tones = {
    amber: "from-amber-500/20 to-amber-200/10 border-amber-700/20",
    green: "from-emerald-500/20 to-emerald-200/10 border-emerald-700/20",
    slate: "from-slate-500/20 to-slate-200/10 border-slate-700/20",
    orange: "from-orange-500/20 to-orange-200/10 border-orange-700/20",
  };

  return (
    <div
      className={`rounded-3xl border bg-gradient-to-br p-5 shadow-panel backdrop-blur ${tones[tone]}`}
    >
      <p className="text-sm font-medium text-slate-500 dark:text-slate-300">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}
