import { prisma } from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { normalizeNullable, parsePagination } from "../utils/pagination.js";
import {
  enforceOutletAccess,
  ensureUserHasOutlet,
  isSuperAdmin,
  resolveScopedOutletId,
  scopeQueryToOutlet,
} from "../utils/accessScope.js";

const getAccessibleAccountWhere = (user, requestedOutletId) => {
  if (isSuperAdmin(user)) {
    return requestedOutletId ? { outletId: requestedOutletId } : {};
  }

  const userOutletId = ensureUserHasOutlet(user);

  if (requestedOutletId && requestedOutletId !== userOutletId) {
    throw new ApiError(403, "You do not have access to the selected outlet");
  }

  if (requestedOutletId) {
    return { outletId: userOutletId };
  }

  return {
    OR: [{ outletId: userOutletId }, { outletId: null }],
  };
};

const getAccessibleAccountIds = async (tx, user, requestedOutletId) => {
  const rows = await tx.account.findMany({
    where: getAccessibleAccountWhere(user, requestedOutletId),
    select: { id: true },
  });

  return rows.map((row) => row.id);
};

const getAccessibleAccountOrThrow = async (tx, accountId, user) => {
  const account = await tx.account.findUnique({
    where: { id: accountId },
  });

  if (!account) {
    throw new ApiError(404, "Account not found");
  }

  enforceOutletAccess(user, account.outletId, {
    allowGlobal: true,
    message: "You do not have access to the selected account",
  });

  return account;
};

export const listAccounts = async (query, user) => {
  const { page, limit, skip } = parsePagination(query);
  const searchWhere = query.search
    ? {
        OR: [
          { name: { contains: query.search, mode: "insensitive" } },
          { code: { contains: query.search, mode: "insensitive" } },
        ],
      }
    : null;
  const accessWhere = getAccessibleAccountWhere(user, query.outletId);
  const where = searchWhere ? { AND: [searchWhere, accessWhere] } : accessWhere;

  const [rows, total] = await Promise.all([
    prisma.account.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: { outlet: true },
    }),
    prisma.account.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const createAccount = async (payload, user) => {
  const outletId = normalizeNullable(resolveScopedOutletId(user, payload.outletId ?? null));

  return prisma.account.create({
    data: {
      outletId,
      name: payload.name,
      code: payload.code,
      type: payload.type,
      openingBalance: payload.openingBalance ?? 0,
      currentBalance: payload.openingBalance ?? 0,
      isSystem: payload.isSystem ?? false,
    },
    include: { outlet: true },
  });
};

export const getGeneralLedger = async (query, user) => {
  const { page, limit, skip } = parsePagination(query);

  if (query.accountId) {
    await getAccessibleAccountOrThrow(prisma, query.accountId, user);
  }

  const accessibleAccountIds = await getAccessibleAccountIds(prisma, user, query.outletId);
  const where = {
    ...(query.accountId ? { accountId: query.accountId } : { accountId: { in: accessibleAccountIds } }),
    ...(query.referenceType ? { referenceType: query.referenceType } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.journalEntry.findMany({
      where,
      skip,
      take: limit,
      orderBy: { entryDate: "desc" },
      include: {
        account: true,
        user: true,
      },
    }),
    prisma.journalEntry.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const transferFunds = async (payload, user) => {
  if (payload.fromAccountId === payload.toAccountId) {
    throw new ApiError(400, "Source and destination accounts must be different");
  }

  return prisma.$transaction(async (tx) => {
    const [fromAccount, toAccount] = await Promise.all([
      getAccessibleAccountOrThrow(tx, payload.fromAccountId, user),
      getAccessibleAccountOrThrow(tx, payload.toAccountId, user),
    ]);

    if (Number(fromAccount.currentBalance) < Number(payload.amount)) {
      throw new ApiError(400, "Insufficient balance in source account");
    }

    await tx.account.update({
      where: { id: fromAccount.id },
      data: {
        currentBalance: {
          decrement: payload.amount,
        },
      },
    });

    await tx.account.update({
      where: { id: toAccount.id },
      data: {
        currentBalance: {
          increment: payload.amount,
        },
      },
    });

    const description = payload.note ?? `Fund transfer from ${fromAccount.name} to ${toAccount.name}`;

    await tx.journalEntry.createMany({
      data: [
        {
          accountId: fromAccount.id,
          userId: user.id,
          referenceType: "TRANSFER",
          description,
          credit: payload.amount,
        },
        {
          accountId: toAccount.id,
          userId: user.id,
          referenceType: "TRANSFER",
          description,
          debit: payload.amount,
        },
      ],
    });

    return {
      amount: payload.amount,
      fromAccount,
      toAccount,
    };
  });
};

export const listExpenses = async (query, user) => {
  const scopedQuery = scopeQueryToOutlet(query, user);
  const { page, limit, skip } = parsePagination(scopedQuery);
  const where = scopedQuery.outletId ? { outletId: scopedQuery.outletId } : {};

  const [rows, total] = await Promise.all([
    prisma.expense.findMany({
      where,
      skip,
      take: limit,
      orderBy: { expenseDate: "desc" },
      include: { outlet: true, account: true },
    }),
    prisma.expense.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const createExpense = async (payload, user) =>
  prisma.$transaction(async (tx) => {
    const outletId = resolveScopedOutletId(user, payload.outletId);
    const account = await getAccessibleAccountOrThrow(tx, payload.accountId, user);

    if (account.outletId && account.outletId !== outletId) {
      throw new ApiError(400, "Expense account must belong to the same outlet");
    }

    const expense = await tx.expense.create({
      data: {
        outletId,
        accountId: payload.accountId,
        title: payload.title,
        category: payload.category,
        amount: payload.amount,
        expenseDate: payload.expenseDate ? new Date(payload.expenseDate) : undefined,
        note: normalizeNullable(payload.note),
      },
      include: { outlet: true, account: true },
    });

    await tx.account.update({
      where: { id: payload.accountId },
      data: {
        currentBalance: {
          decrement: payload.amount,
        },
      },
    });

    await tx.journalEntry.create({
      data: {
        accountId: payload.accountId,
        userId: user.id,
        referenceType: "EXPENSE",
        referenceId: expense.id,
        description: expense.title,
        credit: payload.amount,
      },
    });

    return expense;
  });

export const listIncomes = async (query, user) => {
  const scopedQuery = scopeQueryToOutlet(query, user);
  const { page, limit, skip } = parsePagination(scopedQuery);
  const where = scopedQuery.outletId ? { outletId: scopedQuery.outletId } : {};

  const [rows, total] = await Promise.all([
    prisma.income.findMany({
      where,
      skip,
      take: limit,
      orderBy: { incomeDate: "desc" },
      include: { outlet: true, account: true },
    }),
    prisma.income.count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const createIncome = async (payload, user) =>
  prisma.$transaction(async (tx) => {
    const outletId = resolveScopedOutletId(user, payload.outletId);
    const account = await getAccessibleAccountOrThrow(tx, payload.accountId, user);

    if (account.outletId && account.outletId !== outletId) {
      throw new ApiError(400, "Income account must belong to the same outlet");
    }

    const income = await tx.income.create({
      data: {
        outletId,
        accountId: payload.accountId,
        title: payload.title,
        category: payload.category,
        amount: payload.amount,
        incomeDate: payload.incomeDate ? new Date(payload.incomeDate) : undefined,
        note: normalizeNullable(payload.note),
      },
      include: { outlet: true, account: true },
    });

    await tx.account.update({
      where: { id: payload.accountId },
      data: {
        currentBalance: {
          increment: payload.amount,
        },
      },
    });

    await tx.journalEntry.create({
      data: {
        accountId: payload.accountId,
        userId: user.id,
        referenceType: "INCOME",
        referenceId: income.id,
        description: income.title,
        debit: payload.amount,
      },
    });

    return income;
  });
