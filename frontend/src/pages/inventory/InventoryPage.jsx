import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoadingSpinner } from "../../components/common/LoadingSpinner.jsx";
import { PageHeader } from "../../components/common/PageHeader.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { api } from "../../services/api.js";
import { getApiErrorMessage } from "../../utils/apiError.js";
import { canAccess } from "../../utils/permissions.js";

export function InventoryPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    outletId: "",
    productId: "",
    quantity: 1,
    direction: "IN",
    note: "",
  });
  const [formError, setFormError] = useState("");
  const canManageInventory = canAccess(user, "inventory.manage");

  const { data: stock, isLoading } = useQuery({
    queryKey: ["inventory-stock"],
    queryFn: async () => (await api.get("/inventory/stock", { params: { limit: 100 } })).data,
    retry: false,
  });

  const { data: lowStock } = useQuery({
    queryKey: ["inventory-low-stock"],
    queryFn: async () => (await api.get("/inventory/alerts/low-stock")).data,
    retry: false,
  });

  const { data: outlets = [] } = useQuery({
    queryKey: ["inventory-outlets-select"],
    queryFn: async () => (await api.get("/outlets", { params: { limit: 100 } })).data.data,
    retry: false,
  });

  const { data: products = [] } = useQuery({
    queryKey: ["inventory-products-select"],
    queryFn: async () => (await api.get("/products", { params: { limit: 100 } })).data.data,
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: async (payload) => (await api.post("/inventory/adjustments", payload)).data.data,
    onSuccess: () => {
      setForm({
        outletId: "",
        productId: "",
        quantity: 1,
        direction: "IN",
        note: "",
      });
      setFormError("");
      queryClient.invalidateQueries({ queryKey: ["inventory-stock"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-low-stock"] });
    },
    onError: (error) => setFormError(getApiErrorMessage(error, "Unable to save the stock adjustment.")),
  });

  if (isLoading) return <LoadingSpinner />;
  if (!stock) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
        Inventory data is unavailable. Start the backend and seed the database to use this module.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        description="Branch-wise stock, low stock alerts, stock adjustments, wastage tracking, and movement history."
      />
      {!canManageInventory ? (
        <div className="rounded-3xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-100">
          Inventory is open in monitoring mode. This role can review stock levels and low-stock alerts, while stock adjustments remain restricted to inventory operators.
        </div>
      ) : null}
      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        {canManageInventory ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate({ ...form, quantity: Number(form.quantity) });
            }}
            className="space-y-4 rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70"
          >
            <h2 className="text-xl font-semibold">Stock Adjustment</h2>
            <select
              value={form.outletId}
              onChange={(event) => setForm((current) => ({ ...current, outletId: event.target.value }))}
              className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
            >
              <option value="">Select outlet</option>
              {outlets.map((outlet) => (
                <option key={outlet.id} value={outlet.id}>
                  {outlet.name}
                </option>
              ))}
            </select>
            <select
              value={form.productId}
              onChange={(event) => setForm((current) => ({ ...current, productId: event.target.value }))}
              className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
            >
              <option value="">Select product</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              value={form.quantity}
              onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
              placeholder="Quantity"
              className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
            />
            <select
              value={form.direction}
              onChange={(event) => setForm((current) => ({ ...current, direction: event.target.value }))}
              className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
            >
              <option value="IN">Adjustment In</option>
              <option value="OUT">Adjustment Out</option>
            </select>
            <input
              value={form.note}
              onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
              placeholder="Note"
              className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
            />
            {formError ? <p className="text-sm text-red-700 dark:text-red-300">{formError}</p> : null}
            <button className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950">
              Save Adjustment
            </button>
          </form>
        ) : (
          <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="text-xl font-semibold">Inventory Monitoring</h2>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-300">
              Review stock balances, identify risk items, and use reports for branch-by-branch follow-up.
            </p>
          </div>
        )}

        <div className="space-y-6">
          <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="text-xl font-semibold">Low Stock Alerts</h2>
            <div className="mt-4 space-y-2">
              {(lowStock?.data ?? []).map((item) => (
                <div key={item.id} className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
                  {item.product.name} at {item.outlet.name}: {item.quantity} left
                </div>
              ))}
              {(lowStock?.data ?? []).length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-300">
                  No low stock alerts right now.
                </div>
              ) : null}
            </div>
          </div>

          <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="text-xl font-semibold">Stock Balances</h2>
            <div className="mt-4 space-y-3">
              {stock.data.map((row) => (
                <div key={row.id} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{row.product.name}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-300">
                        {row.outlet.name} - SKU {row.product.sku}
                      </p>
                    </div>
                    <span className="font-semibold">{row.quantity}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
