import dotenv from "dotenv";

dotenv.config();

const parseOrigins = (value) =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export const env = {
  appOrigin: process.env.APP_ORIGIN ?? "http://localhost:5173",
  appOrigins: parseOrigins(process.env.APP_ORIGIN ?? "http://localhost:5173"),
  databaseUrl: process.env.DATABASE_URL ?? "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1d",
  jwtSecret: process.env.JWT_SECRET ?? "change-me",
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 5000),
};
