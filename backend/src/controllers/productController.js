import { z } from "zod";
import bwipjs from "bwip-js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  createProduct,
  deleteProduct,
  findProductByBarcode,
  getProductById,
  listProducts,
  updateProduct,
} from "../services/productService.js";

const productSchema = z.object({
  categoryId: z.string().min(1),
  brandId: z.string().optional().nullable(),
  name: z.string().min(2),
  sku: z.string().min(2),
  barcode: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
  purchasePrice: z.coerce.number().nonnegative(),
  sellingPrice: z.coerce.number().nonnegative(),
  taxRate: z.coerce.number().nonnegative().optional().nullable(),
  reorderLevel: z.coerce.number().int().nonnegative().default(0),
  isActive: z.boolean().optional(),
});

export const getProducts = asyncHandler(async (req, res) => {
  const products = await listProducts(req.query, req.user);

  res.json(
    apiResponse({
      data: products.rows,
      meta: products.pagination,
    }),
  );
});

export const postProduct = asyncHandler(async (req, res) => {
  const payload = productSchema.parse(req.body);
  const product = await createProduct(payload);

  res.status(201).json(
    apiResponse({
      message: "Product created successfully",
      data: product,
    }),
  );
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await getProductById(req.params.id, req.user);

  res.json(apiResponse({ data: product }));
});

export const patchProduct = asyncHandler(async (req, res) => {
  const product = await updateProduct(req.params.id, productSchema.partial().parse(req.body));

  res.json(apiResponse({ message: "Product updated successfully", data: product }));
});

export const removeProduct = asyncHandler(async (req, res) => {
  const result = await deleteProduct(req.params.id);

  res.json(apiResponse({ message: "Product deleted successfully", data: result }));
});

export const getProductByBarcode = asyncHandler(async (req, res) => {
  const product = await findProductByBarcode(req.params.barcode, req.user);
  res.json(apiResponse({ data: product }));
});

export const getBarcodeImage = asyncHandler(async (req, res) => {
  const product = await getProductById(req.params.id, req.user);
  const barcodeValue = product.barcode ?? product.sku;
  const png = await bwipjs.toBuffer({
    bcid: "code128",
    text: barcodeValue,
    scale: 3,
    height: 12,
    includetext: true,
    textxalign: "center",
  });

  res.setHeader("Content-Type", "image/png");
  res.setHeader("Content-Disposition", `inline; filename="${barcodeValue}.png"`);
  res.send(png);
});
