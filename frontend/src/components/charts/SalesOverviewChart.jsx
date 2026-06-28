import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function SalesOverviewChart({ data }) {
  return (
    <div className="rounded-3xl border border-white/40 bg-white/70 p-5 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
      <h2 className="text-lg font-semibold">Sales Overview</h2>
      <div className="mt-6 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
            <XAxis dataKey="label" />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="sales" stroke="#b8860b" strokeWidth={3} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
