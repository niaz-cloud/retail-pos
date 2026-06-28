import { prisma } from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { normalizeNullable, parsePagination } from "../utils/pagination.js";

export const listAccounts = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const where = {
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { code: { contains: query.search, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(query.outletId ? { outletId: query.outletId } : {}),
  };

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

export const createAccount = async (payload) =>
  prisma.account.create({
    data: {
      outletId: normalizeNullable(payload.outletId),
      name: payload.name,
      code: payload.code,
      type: payload.type,
      openingBalance: payload.openingBalance ?? 0,
      currentBalance: payload.openingBalance ?? 0,
      isSystem: payload.isSystem ?? false,
    },
    include: { outlet: true },
  });

export const getGeneralLedger = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const where = {
    ...(query.accountId ? { accountId: query.accountId } : {}),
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

export const transferFunds = async (payload, userId) => {
  if (payload.fromAccountId === payload.toAccountId) {
    throw new ApiError(400, "Source and destination accounts must be different");
  }

  return prisma.$transaction(async (tx) => {
    const [fromAccount, toAccount] = await Promise.all([
      tx.account.findUnique({ where: { id: payload.fromAccountId } }),
      tx.account.findUnique({ where: { id: payload.toAccountId } }),
    ]);

    if (!fromAccount || !toAccount) {
      throw new ApiError(404, "Transfer account not found");
    }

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
          userId,
          referenceType: "TRANSFER",
          description,
          credit: payload.amount,
        },
        {
          accountId: toAccount.id,
          userId,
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

export const listExpenses = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const where = query.outletId ? { outletId: query.outletId } : {};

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

export const createExpense = async (payload, userId) =>
  prisma.$transaction(async (tx) => {
    const expense = await tx.expense.create({
      data: {
        outletId: payload.outletId,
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
        userId,
        referenceType: "EXPENSE",
        referenceId: expense.id,
        description: expense.title,
        credit: payload.amount,
      },
    });

    return expense;
  });

export const listIncomes = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const where = query.outletId ? { outletId: query.outletId } : {};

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

export const createIncome = async (payload, userId) =>
  prisma.$transaction(async (tx) => {
    const income = await tx.income.create({
      data: {
        outletId: payload.outletId,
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
        userId,
        referenceType: "INCOME",
        referenceId: income.id,
        description: income.title,
        debit: payload.amount,
      },
    });

    return income;
  });
