import { prisma } from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { normalizeNullable, parsePagination } from "../utils/pagination.js";

const buildSearchFilter = (search) =>
  search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      }
    : {};

export const listCategories = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const where = buildSearchFilter(query.search);

  const [rows, total] = await Promise.all([
    prisma.category.findMany({
      where,
      skip,
      take: limit,
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { products: true },
        },
      },
    }),
    prisma.category.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const createCategory = async (payload) =>
  prisma.category.create({
    data: {
      name: payload.name,
      description: normalizeNullable(payload.description),
    },
  });

export const updateCategory = async (id, payload) => {
  const existing = await prisma.category.findUnique({ where: { id } });

  if (!existing) {
    throw new ApiError(404, "Category not found");
  }

  return prisma.category.update({
    where: { id },
    data: {
      name: payload.name ?? existing.name,
      description:
        payload.description === undefined
          ? existing.description
          : normalizeNullable(payload.description),
    },
  });
};

export const listBrands = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const where = buildSearchFilter(query.search);

  const [rows, total] = await Promise.all([
    prisma.brand.findMany({
      where,
      skip,
      take: limit,
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { products: true },
        },
      },
    }),
    prisma.brand.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const createBrand = async (payload) =>
  prisma.brand.create({
    data: {
      name: payload.name,
      description: normalizeNullable(payload.description),
    },
  });

export const updateBrand = async (id, payload) => {
  const existing = await prisma.brand.findUnique({ where: { id } });

  if (!existing) {
    throw new ApiError(404, "Brand not found");
  }

  return prisma.brand.update({
    where: { id },
    data: {
      name: payload.name ?? existing.name,
      description:
        payload.description === undefined
          ? existing.description
          : normalizeNullable(payload.description),
    },
  });
};
