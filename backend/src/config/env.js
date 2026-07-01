import dotenv from "dotenv";

dotenv.config();

const parseOrigins = (value) =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const rawNodeEnv = process.env.NODE_ENV ?? "development";

export const env = {
  appOrigin: process.env.APP_ORIGIN ?? "http://localhost:5173",
  appOrigins: parseOrigins(process.env.APP_ORIGIN ?? "http://localhost:5173"),
  databaseUrl: process.env.DATABASE_URL ?? "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1d",
  jwtSecret: process.env.JWT_SECRET ?? "change-me",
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
}
