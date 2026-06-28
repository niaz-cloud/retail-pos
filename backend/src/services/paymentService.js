import { prisma } from "../prisma/client.js";
import { parsePagination } from "../utils/pagination.js";

export const listPayments = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const where = {
    ...(query.referenceType ? { referenceType: query.referenceType } : {}),
    ...(query.direction ? { direction: query.direction } : {}),
    ...(query.accountId ? { accountId: query.accountId } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { paidAt: "desc" },
      include: {
        account: true,
        sale: true,
        purchase: true,
        customer: true,
        supplier: true,
      },
    }),
    prisma.payment.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};
