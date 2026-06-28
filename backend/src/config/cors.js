import { env } from "./env.js";

const localOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

export const isAllowedOrigin = (origin) => {
  if (!origin) {
    return true;
  }

  if (env.appOrigins.includes(origin)) {
    return true;
  }

  if (env.nodeEnv !== "production" && localOriginPattern.test(origin)) {
    return true;
  }

  return false;
};
