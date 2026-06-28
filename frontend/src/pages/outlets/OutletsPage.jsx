import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoadingSpinner } from "../../components/common/LoadingSpinner.jsx";
import { PageHeader } from "../../components/common/PageHeader.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { api } from "../../services/api.js";
import { getApiErrorMessage } from "../../utils/apiError.js";
import { canAccess } from "../../utils/permissions.js";

const createOutletCode = (name) =>
  name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, "")
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((part) => part.slice(0, 3))
    .join("")
    .slice(0, 10);

export function OutletsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    code: "",
    address: "",
    phone: "",
    email: "",
    managerName: "",
  });
  const [formError, setFormError] = useState("");
  const canManageOutlets = canAccess(user, "outlets.manage");

  const { data: outlets, isLoading } = useQuery({
    queryKey: ["outlets"],
    queryFn: async () => (await api.get("/outlets", { params: { limit: 50 } })).data,
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: async (payload) => (await api.post("/outlets", payload)).data.data,
    onSuccess: () => {
      setForm({
        name: "",
        code: "",
        address: "",
        phone: "",
        email: "",
        managerName: "",
      });
      setFormError("");
      queryClient.invalidateQueries({ queryKey: ["outlets"] });
    },
    onError: (error) => {
      setFormError(getApiErrorMessage(error, "Unable to save outlet."));
    },
  });

  const handleNameChange = (value) => {
    setForm((current) => {
      const nextCode =
        !current.code || current.code === createOutletCode(current.name)
          ? createOutletCode(value)
          : current.code;

      return {
        ...current,
        name: value,
        code: nextCode,
      };
    });
  };

  if (isLoading) return <LoadingSpinner />;
  if (!outlets) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
        Outlet data is unavailable. Start the backend and seed the database to use this module.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Outlets"
        description="Create and manage branches, compare outlet sales, and control multi-outlet stock visibility."
      />
      {!canManageOutlets ? (
        <div className="rounded-3xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-100">
          Outlet information is visible for branch comparison and stock review. Only super admin users can add or update outlet records.
        </div>
      ) : null}
      <div className={`grid gap-6 ${canManageOutlets ? "xl:grid-cols-[420px_minmax(0,1fr)]" : ""}`}>
        {canManageOutlets ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setFormError("");
              mutation.mutate({
                ...form,
                code: form.code.trim().toUpperCase(),
                email: form.email || null,
              });
            }}
            className="space-y-4 rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70"
          >
            <div>
              <h2 className="text-xl font-semibold">Create Outlet</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
                Outlet code is required. It can be auto-generated from the outlet name.
              </p>
            </div>

            <label className="block">
              <span className="mb-2 block text-sm font-medium">Outlet Name</span>
              <input
                value={form.name}
                onChange={(event) => handleNameChange(event.target.value)}
                placeholder="California Branch"
                className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium">Outlet Code</span>
              <input
                value={form.code}
                onChange={(event) =>
                  setForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))
                }
                placeholder="CALBRA"
                className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 uppercase dark:border-slate-700 dark:bg-slate-950/50"
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Use a short unique code like `HQ`, `CAL01`, or `DHAKA`.
              </p>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium">Address</span>
              <input
                value={form.address}
                onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))}
                placeholder="Outlet address"
                className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium">Phone</span>
              <input
                value={form.phone}
                onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                placeholder="Contact number"
                className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium">Email</span>
              <input
                type="email"
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                placeholder="branch@example.com"
                className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium">Manager Name</span>
              <input
                value={form.managerName}
                onChange={(event) =>
                  setForm((current) => ({ ...current, managerName: event.target.value }))
                }
                placeholder="Outlet manager"
                className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
              />
            </label>

            {formError ? <p className="text-sm text-red-700 dark:text-red-300">{formError}</p> : null}

            <button
              disabled={mutation.isPending}
              className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
            >
              {mutation.isPending ? "Saving Outlet..." : "Save Outlet"}
            </button>
          </form>
        ) : null}

        <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="text-xl font-semibold">Outlet List</h2>
          <div className="mt-4 space-y-3">
            {outlets.data.map((outlet) => (
              <div key={outlet.id} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{outlet.name}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-300">
                      {outlet.code} {outlet.managerName ? ` - ${outlet.managerName}` : ""}
                    </p>
                  </div>
                  <span className="text-sm text-slate-500 dark:text-slate-300">
                    Users {outlet._count?.users ?? 0}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
