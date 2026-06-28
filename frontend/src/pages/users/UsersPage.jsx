import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoadingSpinner } from "../../components/common/LoadingSpinner.jsx";
import { ModuleStatus } from "../../components/common/ModuleStatus.jsx";
import { PageHeader } from "../../components/common/PageHeader.jsx";
import { api } from "../../services/api.js";
import { getApiErrorMessage } from "../../utils/apiError.js";

export function UsersPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    roleId: "",
    outletId: "",
    status: "ACTIVE",
  });
  const [formError, setFormError] = useState("");

  const { data: usersData, isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: async () => (await api.get("/users", { params: { limit: 100 } })).data,
    retry: false,
  });

  const { data: roles = [] } = useQuery({
    queryKey: ["roles"],
    queryFn: async () => (await api.get("/roles")).data.data,
    retry: false,
  });

  const { data: outlets = [] } = useQuery({
    queryKey: ["user-outlets"],
    queryFn: async () => (await api.get("/outlets", { params: { limit: 100 } })).data.data,
    retry: false,
  });

  const createUser = useMutation({
    mutationFn: async (payload) => (await api.post("/users", payload)).data.data,
    onSuccess: () => {
      setForm({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        roleId: "",
        outletId: "",
        status: "ACTIVE",
      });
      setFormError("");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error) => {
      setFormError(getApiErrorMessage(error, "Unable to create user."));
    },
  });

  if (isLoading) return <LoadingSpinner />;
  if (!usersData) {
    return (
      <ModuleStatus
        title="Users unavailable"
        message="User and role data could not be loaded from the backend."
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Create staff accounts, assign roles, and manage outlet access from one place."
      />

      <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            createUser.mutate({
              ...form,
              outletId: form.outletId || null,
              phone: form.phone || null,
            });
          }}
          className="space-y-4 rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70"
        >
          <h2 className="text-xl font-semibold">Create User</h2>
          {["fullName", "email", "phone", "password"].map((field) => (
            <input
              key={field}
              type={field === "password" ? "password" : "text"}
              value={form[field]}
              onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
              placeholder={field === "fullName" ? "Full name" : field[0].toUpperCase() + field.slice(1)}
              className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
            />
          ))}

          <select
            value={form.roleId}
            onChange={(event) => setForm((current) => ({ ...current, roleId: event.target.value }))}
            className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
          >
            <option value="">Select role</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>

          <select
            value={form.outletId}
            onChange={(event) => setForm((current) => ({ ...current, outletId: event.target.value }))}
            className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
          >
            <option value="">No outlet scope</option>
            {outlets.map((outlet) => (
              <option key={outlet.id} value={outlet.id}>
                {outlet.name}
              </option>
            ))}
          </select>

          <select
            value={form.status}
            onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
            className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
          >
            {["ACTIVE", "INACTIVE", "SUSPENDED"].map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          {formError ? <p className="text-sm text-red-700 dark:text-red-300">{formError}</p> : null}

          <button
            type="submit"
            disabled={createUser.isPending}
            className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
          >
            Save User
          </button>
        </form>

        <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="text-xl font-semibold">Team Directory</h2>
          <div className="mt-4 space-y-3">
            {usersData.data.map((user) => (
              <div key={user.id} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{user.fullName}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-300">
                      {user.email} {user.role?.name ? `• ${user.role.name}` : ""}
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                    {user.status}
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
