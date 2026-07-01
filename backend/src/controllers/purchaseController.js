import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  createPurchaseOrder,
  getPurchaseById,
  listPurchases,
  receivePurchaseGoods,
  returnPurchaseItems,
} from "../services/purchaseService.js";

const purchaseSchema = z.object({
  outletId: z.string().min(1),
  supplierId: z.string().min(1),
  accountId: z.string().optional().nullable(),
  paymentMethod: z.enum(["CASH", "BANK", "MOBILE_BANKING"]).optional(),
  discountAmount: z.coerce.number().nonnegative().optional(),
  paidAmount: z.coerce.number().nonnegative().optional(),
  note: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().positive(),
        unitCost: z.coerce.number().positive(),
        discountAmount: z.coerce.number().nonnegative().optional(),
      }),
    )
    .min(1),
});

const returnSchema = z.object({
  note: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().positive(),
      }),
    )
    .min(1),
});

export const getPurchases = asyncHandler(async (req, res) => {
  const result = await listPurchases(req.query, req.user);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const postPurchase = asyncHandler(async (req, res) => {
  const row = await createPurchaseOrder(purchaseSchema.parse(req.body), req.user);
  res.status(201).json(apiResponse({ message: "Purchase created successfully", data: row }));
});

export const getPurchase = asyncHandler(async (req, res) => {
  const row = await getPurchaseById(req.params.id, req.user);
  res.json(apiResponse({ data: row }));
});

export const postPurchaseGrn = asyncHandler(async (req, res) => {
  const row = await receivePurchaseGoods(req.params.id, req.user);
  res.status(201).json(apiResponse({ message: "Goods received successfully", data: row }));
});

export const postPurchaseReturn = asyncHandler(async (req, res) => {
  const row = await returnPurchaseItems(req.params.id, returnSchema.parse(req.body), req.user);
  res.status(201).json(apiResponse({ message: "Purchase return recorded", data: row }));
});
