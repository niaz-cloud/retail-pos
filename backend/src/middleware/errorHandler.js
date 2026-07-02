import { apiResponse } from "../utils/apiResponse.js";
import { logger } from "../config/logger.js";
import { Sentry } from "../config/sentry.js";

export const notFoundHandler = (req, res) => {
  res.status(404).json(
    apiResponse({
      success: false,
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    }),
  );
};

export const errorHandler = (error, req, res, next) => {
  const statusCode = error.statusCode ?? 500;
  const level = statusCode >= 500 ? "error" : "warn";

  logger[level](
    {
      err: error,
      method: req.method,
      path: req.originalUrl,
      statusCode,
      userId: req.user?.id ?? null,
    },
    "Request failed",
  );

  if (statusCode >= 500) {
    Sentry.captureException(error);
  }

  res.status(statusCode).json(
    apiResponse({
      success: false,
      message: error.message ?? "Internal server error",
      data: error.details ?? null,
    }),
  );
};
