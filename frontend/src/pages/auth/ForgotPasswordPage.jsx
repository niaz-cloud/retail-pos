import { useState } from "react";
import { api } from "../../services/api.js";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      const response = await api.post("/auth/forgot-password", { email });
      setMessage(response.data.message);
    } catch (error) {
      setMessage("Password reset request could not be sent right now.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-xl rounded-[2rem] border border-white/50 bg-white/70 p-8 shadow-panel backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
        <h1 className="text-3xl font-semibold">Forgot Password</h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          Request a password reset link for the selected account email.
        </p>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email address"
            className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
          />
          <button className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950">
            Send reset request
          </button>
        </form>
        {message ? (
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">{message}</p>
        ) : null}
      </div>
    </div>
  );
}
