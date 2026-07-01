import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  createAccount,
  createExpense,
  createIncome,
  getGeneralLedger,
  listAccounts,
  listExpenses,
  listIncomes,
  transferFunds,
} from "../services/accountingService.js";

const accountSchema = z.object({
  outletId: z.string().optional().nullable(),
  name: z.string().min(2),
  code: z.string().min(2),
  type: z.enum(["CASH", "BANK", "MOBILE_BANKING", "ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"]),
  openingBalance: z.coerce.number().default(0),
  isSystem: z.boolean().optional(),
});

const transferSchema = z.object({
  fromAccountId: z.string().min(1),
  toAccountId: z.string().min(1),
  amount: z.coerce.number().positive(),
  note: z.string().optional().nullable(),
});

const expenseSchema = z.object({
  outletId: z.string().min(1),
  accountId: z.string().min(1),
  title: z.string().min(2),
  category: z.string().min(2),
  amount: z.coerce.number().positive(),
  expenseDate: z.string().optional(),
  note: z.string().optional().nullable(),
});

const incomeSchema = z.object({
  outletId: z.string().min(1),
  accountId: z.string().min(1),
  title: z.string().min(2),
  category: z.string().min(2),
  amount: z.coerce.number().positive(),
  incomeDate: z.string().optional(),
  note: z.string().optional().nullable(),
});

export const getAccounts = asyncHandler(async (req, res) => {
  const result = await listAccounts(req.query, req.user);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const postAccount = asyncHandler(async (req, res) => {
  const row = await createAccount(accountSchema.parse(req.body), req.user);
  res.status(201).json(apiResponse({ message: "Account created successfully", data: row }));
});

export const getLedger = asyncHandler(async (req, res) => {
  const result = await getGeneralLedger(req.query, req.user);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const postTransfer = asyncHandler(async (req, res) => {
  const row = await transferFunds(transferSchema.parse(req.body), req.user);
  res.status(201).json(apiResponse({ message: "Fund transfer recorded", data: row }));
});

export const getExpenses = asyncHandler(async (req, res) => {
  const result = await listExpenses(req.query, req.user);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const postExpense = asyncHandler(async (req, res) => {
  const row = await createExpense(expenseSchema.parse(req.body), req.user);
  res.status(201).json(apiResponse({ message: "Expense recorded successfully", data: row }));
});

export const getIncomes = asyncHandler(async (req, res) => {
  const result = await listIncomes(req.query, req.user);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const postIncome = asyncHandler(async (req, res) => {
  const row = await createIncome(incomeSchema.parse(req.body), req.user);
  res.status(201).json(apiResponse({ message: "Income recorded successfully", data: row }));
});
