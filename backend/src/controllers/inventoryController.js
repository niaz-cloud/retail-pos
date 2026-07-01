import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  createStockAdjustment,
  createWastage,
  listInventoryHistory,
  listInventoryStock,
  listLowStockAlerts,
} from "../services/inventoryService.js";

const adjustmentSchema = z.object({
  outletId: z.string().min(1),
  productId: z.string().min(1),
  quantity: z.coerce.number().int().positive(),
  direction: z.enum(["IN", "OUT"]),
  note: z.string().optional().nullable(),
});

const wastageSchema = z.object({
  outletId: z.string().min(1),
  productId: z.string().min(1),
  quantity: z.coerce.number().int().positive(),
  note: z.string().optional().nullable(),
});

export const getInventoryStock = asyncHandler(async (req, res) => {
  const result = await listInventoryStock(req.query, req.user);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const getInventoryHistory = asyncHandler(async (req, res) => {
  const result = await listInventoryHistory(req.query, req.user);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const postInventoryAdjustment = asyncHandler(async (req, res) => {
  const row = await createStockAdjustment(adjustmentSchema.parse(req.body), req.user);
  res.status(201).json(apiResponse({ message: "Stock adjustment recorded", data: row }));
});

export const postWastage = asyncHandler(async (req, res) => {
  const row = await createWastage(wastageSchema.parse(req.body), req.user);
  res.status(201).json(apiResponse({ message: "Wastage recorded", data: row }));
});

export const getLowStockAlerts = asyncHandler(async (req, res) => {
  const rows = await listLowStockAlerts(req.query, req.user);
  res.json(apiResponse({ data: rows }));
});
