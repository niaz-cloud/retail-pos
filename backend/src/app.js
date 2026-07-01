import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { isAllowedOrigin } from "./config/cors.js";
import apiRoutes from "./routes/index.js";
import { env } from "./config/env.js";
import { prisma } from "./prisma/client.js";
import { ApiError } from "./utils/ApiError.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

export const app = express();
app.set("trust proxy", 1);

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
app.use(helmet());
app.use(morgan("dev"));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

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
