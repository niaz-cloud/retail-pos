import dotenv from "dotenv";

dotenv.config();

const parseOrigins = (value) =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const rawNodeEnv = process.env.NODE_ENV ?? "development";
const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  appOrigin: process.env.APP_ORIGIN ?? "http://localhost:5173",
  appOrigins: parseOrigins(process.env.APP_ORIGIN ?? "http://localhost:5173"),
  databaseUrl: process.env.DATABASE_URL ?? "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1d",
  jwtSecret: process.env.JWT_SECRET ?? "change-me",
  logLevel: process.env.LOG_LEVEL ?? (rawNodeEnv === "production" ? "info" : "debug"),
  publicApiUrl: process.env.PUBLIC_API_URL ?? process.env.APP_ORIGIN ?? "http://localhost:5000",
  redisUrl: process.env.REDIS_URL ?? "",
  smtpHost: process.env.SMTP_HOST ?? "",
  smtpPort: toNumber(process.env.SMTP_PORT, 587),
  smtpSecure: process.env.SMTP_SECURE === "true",
  smtpUser: process.env.SMTP_USER ?? "",
  smtpPass: process.env.SMTP_PASS ?? "",
  smtpFrom: process.env.SMTP_FROM ?? "Retail POS <no-reply@retailpos.local>",
  sentryDsn: process.env.SENTRY_DSN ?? "",
  uploadDir: process.env.UPLOAD_DIR ?? "uploads",
  maxUploadSizeMb: toNumber(process.env.MAX_UPLOAD_SIZE_MB, 5),
  workerConcurrency: toNumber(process.env.WORKER_CONCURRENCY, 5),
  companyName: process.env.COMPANY_NAME ?? "Retail POS Platform",
  companyEmail: process.env.COMPANY_EMAIL ?? "support@retailpos.local",
  companyPhone: process.env.COMPANY_PHONE ?? "",
  companyAddress: process.env.COMPANY_ADDRESS ?? "Dhaka, Bangladesh",
  companyLogoUrl: process.env.COMPANY_LOGO_URL ?? "",
  nodeEnv: rawNodeEnv,
  port: Number(process.env.PORT ?? 5000),
};

if (!env.databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

if (!Number.isInteger(env.port) || env.port <= 0) {
  throw new Error("PORT must be a valid positive integer");
}

if (env.nodeEnv === "production") {
  if (!process.env.APP_ORIGIN) {
    throw new Error("APP_ORIGIN must be defined in production");
  }

  if (env.jwtSecret === "change-me" || env.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be set to a strong value with at least 32 characters in production");
  }

  if (!env.redisUrl) {
    throw new Error("REDIS_URL must be defined in production");
  }
}
