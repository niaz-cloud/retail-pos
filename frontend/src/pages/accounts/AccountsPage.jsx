import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoadingSpinner } from "../../components/common/LoadingSpinner.jsx";
import { PageHeader } from "../../components/common/PageHeader.jsx";
import { api } from "../../services/api.js";
import { getApiErrorMessage } from "../../utils/apiError.js";
import { formatCurrency } from "../../utils/format.js";

export function AccountsPage() {
  const queryClient = useQueryClient();
  const [accountForm, setAccountForm] = useState({
    name: "",
    code: "",
    type: "CASH",
    openingBalance: 0,
    outletId: "",
  });
  const [transferForm, setTransferForm] = useState({
    fromAccountId: "",
    toAccountId: "",
    amount: 0,
    note: "",
  });
  const [accountError, setAccountError] = useState("");
  const [transferError, setTransferError] = useState("");

  const { data: accounts, isLoading } = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => (await api.get("/accounts", { params: { limit: 100 } })).data,
    retry: false,
  });

  const { data: ledger } = useQuery({
    queryKey: ["ledger"],
    queryFn: async () => (await api.get("/accounts/ledger", { params: { limit: 30 } })).data,
    retry: false,
  });

  const { data: outlets = [] } = useQuery({
    queryKey: ["account-outlets-select"],
    queryFn: async () => (await api.get("/outlets", { params: { limit: 100 } })).data.data,
    retry: false,
  });

  const createAccount = useMutation({
    mutationFn: async (payload) => (await api.post("/accounts", payload)).data.data,
    onSuccess: () => {
      setAccountForm({
        name: "",
        code: "",
        type: "CASH",
        openingBalance: 0,
        outletId: "",
      });
      setAccountError("");
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
    onError: (error) => setAccountError(getApiErrorMessage(error, "Unable to create account.")),
  });

  const transferFunds = useMutation({
    mutationFn: async (payload) => (await api.post("/accounts/transfers", payload)).data.data,
    onSuccess: () => {
      setTransferForm({
        fromAccountId: "",
        toAccountId: "",
        amount: 0,
        note: "",
      });
      setTransferError("");
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["ledger"] });
    },
    onError: (error) => setTransferError(getApiErrorMessage(error, "Unable to transfer funds.")),
  });

  if (isLoading) return <LoadingSpinner />;
  if (!accounts || !ledger) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
        Accounting data is unavailable. Start the backend and seed the database to use this module.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts"
        description="Cash, bank, mobile banking, income, expenses, journal entries, ledgers, transfers, and financial statements."
      />
      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="space-y-6">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              createAccount.mutate({
                ...accountForm,
                outletId: accountForm.outletId || null,
                openingBalance: Number(accountForm.openingBalance || 0),
              });
            }}
            className="space-y-4 rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70"
          >
            <h2 className="text-xl font-semibold">Create Account</h2>
            <input className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" placeholder="Name" value={accountForm.name} onChange={(event) => setAccountForm((current) => ({ ...current, name: event.target.value }))} />
            <input className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" placeholder="Code" value={accountForm.code} onChange={(event) => setAccountForm((current) => ({ ...current, code: event.target.value }))} />
            <select className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" value={accountForm.type} onChange={(event) => setAccountForm((current) => ({ ...current, type: event.target.value }))}>
              {["CASH", "BANK", "MOBILE_BANKING", "ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"].map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            <select className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" value={accountForm.outletId} onChange={(event) => setAccountForm((current) => ({ ...current, outletId: event.target.value }))}>
              <option value="">No outlet scope</option>
              {outlets.map((outlet) => (
                <option key={outlet.id} value={outlet.id}>{outlet.name}</option>
              ))}
            </select>
            <input type="number" className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" placeholder="Opening balance" value={accountForm.openingBalance} onChange={(event) => setAccountForm((current) => ({ ...current, openingBalance: event.target.value }))} />
            {accountError ? <p className="text-sm text-red-700 dark:text-red-300">{accountError}</p> : null}
            <button className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950">Save Account</button>
          </form>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              transferFunds.mutate({ ...transferForm, amount: Number(transferForm.amount || 0) });
            }}
            className="space-y-4 rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70"
          >
            <h2 className="text-xl font-semibold">Fund Transfer</h2>
            <select className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" value={transferForm.fromAccountId} onChange={(event) => setTransferForm((current) => ({ ...current, fromAccountId: event.target.value }))}>
              <option value="">From account</option>
              {accounts.data.map((account) => (
                <option key={account.id} value={account.id}>{account.name}</option>
              ))}
            </select>
            <select className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" value={transferForm.toAccountId} onChange={(event) => setTransferForm((current) => ({ ...current, toAccountId: event.target.value }))}>
              <option value="">To account</option>
              {accounts.data.map((account) => (
                <option key={account.id} value={account.id}>{account.name}</option>
              ))}
            </select>
            <input type="number" className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" placeholder="Amount" value={transferForm.amount} onChange={(event) => setTransferForm((current) => ({ ...current, amount: event.target.value }))} />
            <input className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50" placeholder="Note" value={transferForm.note} onChange={(event) => setTransferForm((current) => ({ ...current, note: event.target.value }))} />
            {transferError ? <p className="text-sm text-red-700 dark:text-red-300">{transferError}</p> : null}
            <button className="w-full rounded-2xl bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950">Transfer Funds</button>
          </form>
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="text-xl font-semibold">Accounts</h2>
            <div className="mt-4 space-y-3">
              {accounts.data.map((account) => (
                <div key={account.id} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{account.name}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-300">{account.code} - {account.type}</p>
                    </div>
                    <span className="font-semibold">{formatCurrency(account.currentBalance)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="text-xl font-semibold">Recent Ledger Entries</h2>
            <div className="mt-4 space-y-3">
              {ledger.data.map((row) => (
                <div key={row.id} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{row.account.name}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-300">{row.description}</p>
                    </div>
                    <span className="font-semibold">
                      {formatCurrency(Number(row.debit) || Number(row.credit))}
                    </span>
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
