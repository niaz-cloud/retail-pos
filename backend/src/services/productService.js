import { prisma } from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { isSuperAdmin } from "../utils/accessScope.js";
import { normalizeNullable, parsePagination } from "../utils/pagination.js";

const getProductStockInclude = (user) => ({
  include: {
    outlet: true,
  },
  ...(!isSuperAdmin(user) && user?.outletId ? { where: { outletId: user.outletId } } : {}),
});

export const listProducts = async (query, user) => {
  const { page, limit, skip } = parsePagination(query);
  const where = {
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { sku: { contains: query.search, mode: "insensitive" } },
            { barcode: { contains: query.search, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.brandId ? { brandId: query.brandId } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive === "true" } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      include: {
        category: true,
        brand: true,
        productStocks: getProductStockInclude(user),
      },
      orderBy: {
        createdAt: "desc",
      },
    }),
    prisma.product.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const createProduct = async (payload) =>
  prisma.product.create({
    data: {
      categoryId: payload.categoryId,
      brandId: normalizeNullable(payload.brandId),
      name: payload.name,
      sku: payload.sku,
      barcode: normalizeNullable(payload.barcode),
      description: normalizeNullable(payload.description),
      imageUrl: normalizeNullable(payload.imageUrl),
      purchasePrice: payload.purchasePrice,
      sellingPrice: payload.sellingPrice,
      taxRate: payload.taxRate,
      reorderLevel: payload.reorderLevel ?? 0,
      isActive: payload.isActive ?? true,
    },
    include: {
      category: true,
      brand: true,
    },
  });

export const getProductById = async (id, user) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      brand: true,
      productStocks: getProductStockInclude(user),
    },
  });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return product;
};

export const updateProduct = async (id, payload) => {
  const product = await prisma.product.findUnique({
    where: { id },
  });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return prisma.product.update({
    where: { id },
    data: {
      categoryId: payload.categoryId,
      brandId: normalizeNullable(payload.brandId),
      name: payload.name,
      sku: payload.sku,
      barcode: normalizeNullable(payload.barcode),
      description: normalizeNullable(payload.description),
      imageUrl: normalizeNullable(payload.imageUrl),
      purchasePrice: payload.purchasePrice,
      sellingPrice: payload.sellingPrice,
      taxRate: payload.taxRate,
      reorderLevel: payload.reorderLevel,
      isActive: payload.isActive,
    },
    include: {
      category: true,
      brand: true,
    },
  });
};

export const deleteProduct = async (id) => {
  const product = await prisma.product.findUnique({
    where: { id },
  });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  await prisma.product.delete({
    where: { id },
  });

  return { id };
};

export const findProductByBarcode = async (barcode, user) => {
  const product = await prisma.product.findUnique({
    where: { barcode },
    include: {
      category: true,
      brand: true,
      productStocks: getProductStockInclude(user),
    },
  });

  if (!product) {
    throw new ApiError(404, "Product not found for this barcode");
  }

  return product;
};
