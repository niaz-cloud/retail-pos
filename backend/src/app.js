import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import path from "node:path";
import pinoHttp from "pino-http";
import { isAllowedOrigin } from "./config/cors.js";
import apiRoutes from "./routes/index.js";
import { env } from "./config/env.js";
import { prisma } from "./prisma/client.js";
import { ApiError } from "./utils/ApiError.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { logger } from "./config/logger.js";
import { initSentry, Sentry } from "./config/sentry.js";

export const app = express();
app.set("trust proxy", 1);
initSentry();
const uploadRoot = path.resolve(process.cwd(), env.uploadDir);

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }

      return callback(new ApiError(403, `Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
  }),
);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "img-src": ["'self'", "data:", "blob:"],
        "script-src": ["'self'"],
        "style-src": ["'self'", "'unsafe-inline'"],
      },
    },
    referrerPolicy: { policy: "no-referrer" },
  }),
);
app.use(
  pinoHttp({
    logger,
    customSuccessMessage(req, res) {
      return `${req.method} ${req.url} completed with ${res.statusCode}`;
    },
    customErrorMessage(req, res, error) {
      return `${req.method} ${req.url} failed with ${res.statusCode}: ${error.message}`;
    },
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use("/uploads", express.static(uploadRoot));

app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Retail POS API is healthy",
  });
});

app.get("/health/ready", async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      success: true,
      message: "Retail POS API is ready",
      checks: {
        database: "up",
      },
    });
  } catch (error) {
    next(new ApiError(503, "Retail POS API is not ready"));
  }
});

app.use("/api/v1", apiRoutes);
app.use(notFoundHandler);
app.use(errorHandler);
