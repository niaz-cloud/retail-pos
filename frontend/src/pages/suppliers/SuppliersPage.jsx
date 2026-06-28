import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoadingSpinner } from "../../components/common/LoadingSpinner.jsx";
import { PageHeader } from "../../components/common/PageHeader.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { api } from "../../services/api.js";
import { formatCurrency } from "../../utils/format.js";
import { canAccess } from "../../utils/permissions.js";

export function SuppliersPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    companyName: "",
    contactName: "",
    phone: "",
    email: "",
    address: "",
    openingDue: 0,
  });
  const canManageSuppliers = canAccess(user, "suppliers.manage");

  const { data: suppliers, isLoading } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => (await api.get("/suppliers", { params: { limit: 50 } })).data,
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: async (payload) => (await api.post("/suppliers", payload)).data.data,
    onSuccess: () => {
      setForm({
        companyName: "",
        contactName: "",
        phone: "",
        email: "",
        address: "",
        openingDue: 0,
      });
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
    },
  });

  if (isLoading) return <LoadingSpinner />;
  if (!suppliers) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
        Supplier data is unavailable. Start the backend and seed the database to use this module.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suppliers"
        description="Supplier CRUD, payable ledger, purchase history, payment records, and statements."
      />
      {!canManageSuppliers ? (
        <div className="rounded-3xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-100">
          Supplier records are open in review mode. This role can monitor supplier balances and contacts without changing master data.
        </div>
      ) : null}
      <div className={`grid gap-6 ${canManageSuppliers ? "xl:grid-cols-[380px_minmax(0,1fr)]" : ""}`}>
        {canManageSuppliers ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate({
                ...form,
                openingDue: Number(form.openingDue || 0),
                email: form.email || null,
                phone: form.phone || null,
                contactName: form.contactName || null,
              });
            }}
            className="space-y-4 rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70"
          >
            <h2 className="text-xl font-semibold">Add Supplier</h2>
            {["companyName", "contactName", "phone", "email", "address", "openingDue"].map((field) => (
              <input
                key={field}
                value={form[field]}
                onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
                placeholder={field === "openingDue" ? "Opening due" : field[0].toUpperCase() + field.slice(1)}
                className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
              />
            ))}
            <button className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950">
              Save Supplier
            </button>
          </form>
        ) : null}

        <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="text-xl font-semibold">Supplier List</h2>
          <div className="mt-4 space-y-3">
            {suppliers.data.map((supplier) => {
              const latestLedger = supplier.ledgers?.[0];
              const due = Number(latestLedger?.balance ?? supplier.openingDue ?? 0);

              return (
                <div key={supplier.id} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{supplier.companyName}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-300">
                        {supplier.contactName ?? "No contact"} {supplier.phone ? ` - ${supplier.phone}` : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                      Due {formatCurrency(due)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
