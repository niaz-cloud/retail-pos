import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import { listPayments } from "../services/paymentService.js";

export const getPayments = asyncHandler(async (req, res) => {
  const result = await listPayments(req.query, req.user);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});
