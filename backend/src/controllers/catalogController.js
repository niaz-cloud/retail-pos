import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  createBrand,
  createCategory,
  listBrands,
  listCategories,
  updateBrand,
  updateCategory,
} from "../services/catalogService.js";

const schema = z.object({
  name: z.string().min(2),
  description: z.string().optional().nullable(),
});

export const getCategories = asyncHandler(async (req, res) => {
  const result = await listCategories(req.query);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const postCategory = asyncHandler(async (req, res) => {
  const result = await createCategory(schema.parse(req.body));
  res.status(201).json(apiResponse({ message: "Category created successfully", data: result }));
});

export const patchCategory = asyncHandler(async (req, res) => {
  const result = await updateCategory(req.params.id, schema.partial().parse(req.body));
  res.json(apiResponse({ message: "Category updated successfully", data: result }));
});

export const getBrands = asyncHandler(async (req, res) => {
  const result = await listBrands(req.query);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const postBrand = asyncHandler(async (req, res) => {
  const result = await createBrand(schema.parse(req.body));
  res.status(201).json(apiResponse({ message: "Brand created successfully", data: result }));
});

export const patchBrand = asyncHandler(async (req, res) => {
  const result = await updateBrand(req.params.id, schema.partial().parse(req.body));
  res.json(apiResponse({ message: "Brand updated successfully", data: result }));
});
