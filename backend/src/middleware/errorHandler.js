import { apiResponse } from "../utils/apiResponse.js";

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

  res.status(statusCode).json(
    apiResponse({
      success: false,
      message: error.message ?? "Internal server error",
      data: error.details ?? null,
    }),
  );
};
