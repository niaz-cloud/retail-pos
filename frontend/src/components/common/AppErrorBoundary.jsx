import { Component } from "react";
import * as Sentry from "@sentry/react";

export class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: "",
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message ?? "Unexpected application error",
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Retail POS frontend crashed:", error, errorInfo);
    Sentry.captureException(error, { extra: errorInfo });
  }

  handleReset = () => {
    window.localStorage.removeItem("retail-pos-token");
    window.localStorage.removeItem("retail-pos-user");
    window.location.assign("/login");
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center px-4">
          <div className="w-full max-w-2xl rounded-[2rem] border border-red-200 bg-white/85 p-8 shadow-panel backdrop-blur dark:border-red-900/40 dark:bg-slate-900/85">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-red-700 dark:text-red-300">
              Frontend Error
            </p>
            <h1 className="mt-4 text-3xl font-semibold">The app hit a runtime error.</h1>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              {this.state.errorMessage}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
              >
                Clear session and go to login
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-semibold dark:border-slate-700"
              >
                Reload page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
