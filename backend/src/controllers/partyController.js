import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  createCustomer,
  createSupplier,
  getCustomerById,
  getCustomerLedger,
  getSupplierById,
  getSupplierLedger,
  listCustomers,
  listSuppliers,
  paySupplierDue,
  receiveCustomerPayment,
  updateCustomer,
  updateSupplier,
} from "../services/partyService.js";

const customerSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  address: z.string().optional().nullable(),
  openingDue: z.coerce.number().nonnegative().optional(),
});

const supplierSchema = z.object({
  companyName: z.string().min(2),
  contactName: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  address: z.string().optional().nullable(),
  openingDue: z.coerce.number().nonnegative().optional(),
});

const paymentSchema = z.object({
  accountId: z.string().min(1),
  amount: z.coerce.number().positive(),
  note: z.string().optional().nullable(),
});

export const getCustomers = asyncHandler(async (req, res) => {
  const result = await listCustomers(req.query);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const postCustomer = asyncHandler(async (req, res) => {
  const row = await createCustomer(customerSchema.parse(req.body));
  res.status(201).json(apiResponse({ message: "Customer created successfully", data: row }));
});

export const getCustomer = asyncHandler(async (req, res) => {
  const row = await getCustomerById(req.params.id);
  res.json(apiResponse({ data: row }));
});

export const patchCustomer = asyncHandler(async (req, res) => {
  const row = await updateCustomer(req.params.id, customerSchema.partial().parse(req.body));
  res.json(apiResponse({ message: "Customer updated successfully", data: row }));
});

export const getCustomerLedgerEntries = asyncHandler(async (req, res) => {
  const rows = await getCustomerLedger(req.params.id);
  res.json(apiResponse({ data: rows }));
});

export const getCustomerStatement = asyncHandler(async (req, res) => {
  const row = await getCustomerById(req.params.id);
  const ledger = await getCustomerLedger(req.params.id);
  res.json(apiResponse({ data: { customer: row, ledger } }));
});

export const postCustomerPayment = asyncHandler(async (req, res) => {
  const payload = paymentSchema.parse(req.body);
  const row = await receiveCustomerPayment({
    customerId: req.params.id,
    ...payload,
  });
  res.status(201).json(apiResponse({ message: "Customer payment recorded", data: row }));
});

export const getSuppliers = asyncHandler(async (req, res) => {
  const result = await listSuppliers(req.query);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const postSupplier = asyncHandler(async (req, res) => {
  const row = await createSupplier(supplierSchema.parse(req.body));
  res.status(201).json(apiResponse({ message: "Supplier created successfully", data: row }));
});

export const getSupplier = asyncHandler(async (req, res) => {
  const row = await getSupplierById(req.params.id);
  res.json(apiResponse({ data: row }));
});

export const patchSupplier = asyncHandler(async (req, res) => {
  const row = await updateSupplier(req.params.id, supplierSchema.partial().parse(req.body));
  res.json(apiResponse({ message: "Supplier updated successfully", data: row }));
});

export const getSupplierLedgerEntries = asyncHandler(async (req, res) => {
  const rows = await getSupplierLedger(req.params.id);
  res.json(apiResponse({ data: rows }));
});

export const getSupplierStatement = asyncHandler(async (req, res) => {
  const row = await getSupplierById(req.params.id);
  const ledger = await getSupplierLedger(req.params.id);
  res.json(apiResponse({ data: { supplier: row, ledger } }));
});

export const postSupplierPayment = asyncHandler(async (req, res) => {
  const payload = paymentSchema.parse(req.body);
  const row = await paySupplierDue({
    supplierId: req.params.id,
    ...payload,
  });
  res.status(201).json(apiResponse({ message: "Supplier payment recorded", data: row }));
});
