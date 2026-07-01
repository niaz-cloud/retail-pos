import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  createSaleTransaction,
  getSaleById,
  listSales,
  recordSalePayment,
} from "../services/posService.js";

const saleSchema = z.object({
  outletId: z.string().min(1),
  customerId: z.string().optional().nullable(),
  accountId: z.string().optional().nullable(),
  paymentMethod: z.enum(["CASH", "BANK", "MOBILE_BANKING"]),
  discountAmount: z.coerce.number().nonnegative().default(0),
  paidAmount: z.coerce.number().nonnegative(),
  note: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().positive(),
        unitPrice: z.coerce.number().nonnegative(),
        discountAmount: z.coerce.number().nonnegative().optional(),
      }),
    )
    .min(1),
});

const salePaymentSchema = z.object({
  accountId: z.string().min(1),
  amount: z.coerce.number().positive(),
  paymentMethod: z.enum(["CASH", "BANK", "MOBILE_BANKING"]),
  note: z.string().optional().nullable(),
});

export const getSales = asyncHandler(async (req, res) => {
  const rows = await listSales(req.query, req.user);
  res.json(apiResponse({ data: rows }));
});

export const createSale = asyncHandler(async (req, res) => {
  const payload = saleSchema.parse(req.body);
  const result = await createSaleTransaction(payload, req.user);

  res.status(201).json(
    apiResponse({
      message: "Sale completed successfully",
      data: result,
    }),
  );
});

export const getSale = asyncHandler(async (req, res) => {
  const row = await getSaleById(req.params.id, req.user);
  res.json(apiResponse({ data: row }));
});

export const postSalePayment = asyncHandler(async (req, res) => {
  const payload = salePaymentSchema.parse(req.body);
  const row = await recordSalePayment(
    {
      saleId: req.params.id,
      ...payload,
    },
    req.user,
  );

  res.status(201).json(apiResponse({ message: "Sale payment recorded", data: row }));
});

export const getSaleReceipt = asyncHandler(async (req, res) => {
  const row = await getSaleById(req.params.id, req.user);
  res.json(
    apiResponse({
      data: {
        invoiceNo: row.invoiceNo,
        saleDate: row.saleDate,
        outlet: row.outlet,
        customer: row.customer,
        items: row.items,
        totals: {
          subTotal: row.subTotal,
          discountAmount: row.discountAmount,
          taxAmount: row.taxAmount,
          paidAmount: row.paidAmount,
          dueAmount: row.dueAmount,
          grandTotal: row.grandTotal,
        },
      },
    }),
  );
});
