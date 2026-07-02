import * as Sentry from "@sentry/node";
import { env } from "./env.js";

let sentryEnabled = false;

export const initSentry = () => {
  if (!env.sentryDsn || sentryEnabled) {
    return;
  }

  Sentry.init({
    dsn: env.sentryDsn,
    environment: env.nodeEnv,
    tracesSampleRate: env.nodeEnv === "production" ? 0.1 : 1,
  });

  sentryEnabled = true;
};

export { Sentry };

