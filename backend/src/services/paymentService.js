import { prisma } from "../prisma/client.js";
import { ensureUserHasOutlet, isSuperAdmin } from "../utils/accessScope.js";
import { parsePagination } from "../utils/pagination.js";

const getAccessibleAccountFilter = (user) => {
  if (isSuperAdmin(user)) {
    return {};
  }

  const outletId = ensureUserHasOutlet(user);

  return {
    OR: [{ outletId }, { outletId: null }],
  };
};

export const listPayments = async (query, user) => {
  const { page, limit, skip } = parsePagination(query);
  const accountWhere = getAccessibleAccountFilter(user);
  const accessibleAccounts = await prisma.account.findMany({
    where: query.accountId ? { id: query.accountId, ...accountWhere } : accountWhere,
    select: { id: true },
  });

  const where = {
    ...(query.referenceType ? { referenceType: query.referenceType } : {}),
    ...(query.direction ? { direction: query.direction } : {}),
    accountId: {
      in: accessibleAccounts.map((account) => account.id),
    },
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
