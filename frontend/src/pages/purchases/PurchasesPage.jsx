import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoadingSpinner } from "../../components/common/LoadingSpinner.jsx";
import { PageHeader } from "../../components/common/PageHeader.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { api } from "../../services/api.js";
import { getApiErrorMessage } from "../../utils/apiError.js";
import { formatCurrency } from "../../utils/format.js";
import { canAccess } from "../../utils/permissions.js";

export function PurchasesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    outletId: "",
    supplierId: "",
    productId: "",
    quantity: 1,
    unitCost: 0,
    paidAmount: 0,
    accountId: "",
    paymentMethod: "CASH",
    note: "",
  });
  const [formError, setFormError] = useState("");
  const canManagePurchases = canAccess(user, "purchases.manage");

  const { data: purchases, isLoading } = useQuery({
    queryKey: ["purchases"],
    queryFn: async () => (await api.get("/purchases", { params: { limit: 50 } })).data,
    retry: false,
  });
  const { data: outlets = [] } = useQuery({
    queryKey: ["purchase-outlets-select"],
    queryFn: async () => (await api.get("/outlets", { params: { limit: 100 } })).data.data,
    retry: false,
  });
  const { data: suppliers = [] } = useQuery({
    queryKey: ["purchase-suppliers-select"],
    queryFn: async () => (await api.get("/suppliers", { params: { limit: 100 } })).data.data,
    retry: false,
  });
  const { data: products = [] } = useQuery({
    queryKey: ["purchase-products-select"],
    queryFn: async () => (await api.get("/products", { params: { limit: 100 } })).data.data,
    retry: false,
  });
  const { data: accounts = [] } = useQuery({
    queryKey: ["purchase-accounts-select"],
    queryFn: async () => (await api.get("/accounts", { params: { limit: 100 } })).data.data,
    retry: false,
  });

  const createPurchase = useMutation({
    mutationFn: async (payload) => (await api.post("/purchases", payload)).data.data,
    onSuccess: () => {
      setFormError("");
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
    },
    onError: (error) => setFormError(getApiErrorMessage(error, "Unable to save the purchase.")),
  });
  const receiveGoods = useMutation({
    mutationFn: async (purchaseId) => (await api.post(`/purchases/${purchaseId}/grn`)).data.data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["purchases"] }),
  });

  if (isLoading) return <LoadingSpinner />;
  if (!purchases) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
        Purchase data is unavailable. Start the backend and seed the database to use this module.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchases"
        description="Supplier selection, purchase orders, GRN handling, invoices, history, and returns."
      />
      {!canManagePurchases ? (
        <div className="rounded-3xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-100">
          This role can review purchase activity and received status. Creating purchase orders and posting GRN updates remain limited to purchasing operators.
        </div>
      ) : null}
      <div className={`grid gap-6 ${canManagePurchases ? "xl:grid-cols-[400px_minmax(0,1fr)]" : ""}`}>
        {canManagePurchases ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setFormError("");
              createPurchase.mutate({
                outletId: form.outletId,
                supplierId: form.supplierId,
                accountId: form.accountId || null,
                paymentMethod: form.paymentMethod,
                paidAmount: Number(form.paidAmount || 0),
                note: form.note || null,
                items: [
                  {
                    productId: form.productId,
                    quantity: Number(form.quantity || 1),
                    unitCost: Number(form.unitCost || 0),
                  },
                ],
              });
            }}
            className="space-y-4 rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70"
          >
            <h2 className="text-xl font-semibold">Create Purchase</h2>
            <select className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" value={form.outletId} onChange={(event) => setForm((current) => ({ ...current, outletId: event.target.value }))}>
              <option value="">Select outlet</option>
              {outlets.map((outlet) => (
                <option key={outlet.id} value={outlet.id}>{outlet.name}</option>
              ))}
            </select>
            <select className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" value={form.supplierId} onChange={(event) => setForm((current) => ({ ...current, supplierId: event.target.value }))}>
              <option value="">Select supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>{supplier.companyName}</option>
              ))}
            </select>
            <select className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" value={form.productId} onChange={(event) => setForm((current) => ({ ...current, productId: event.target.value }))}>
              <option value="">Select product</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>{product.name}</option>
              ))}
            </select>
            <input type="number" min="1" placeholder="Quantity" value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))} className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" />
            <input type="number" min="0" placeholder="Unit cost" value={form.unitCost} onChange={(event) => setForm((current) => ({ ...current, unitCost: event.target.value }))} className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" />
            <select className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" value={form.accountId} onChange={(event) => setForm((current) => ({ ...current, accountId: event.target.value }))}>
              <option value="">No upfront payment</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>{account.name}</option>
              ))}
            </select>
            <input type="number" min="0" placeholder="Paid amount" value={form.paidAmount} onChange={(event) => setForm((current) => ({ ...current, paidAmount: event.target.value }))} className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" />
            {formError ? <p className="text-sm text-red-700 dark:text-red-300">{formError}</p> : null}
            <button className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950">Save Purchase</button>
          </form>
        ) : null}

        <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="text-xl font-semibold">Purchase History</h2>
          <div className="mt-4 space-y-3">
            {purchases.data.map((purchase) => (
              <div key={purchase.id} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{purchase.referenceNo}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-300">
                      {purchase.supplier.companyName} - {purchase.outlet.name}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(purchase.grandTotal)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-300">{purchase.status}</p>
                  </div>
                </div>
                {canManagePurchases && purchase.status !== "RECEIVED" ? (
                  <button
                    type="button"
                    onClick={() => receiveGoods.mutate(purchase.id)}
                    className="mt-3 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950"
                  >
                    Mark GRN Received
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
