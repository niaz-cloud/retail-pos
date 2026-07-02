import { prisma } from "../prisma/client.js";
import { ApiError } from "../utils/ApiError.js";
import { normalizeNullable, parsePagination } from "../utils/pagination.js";
import { queueNotification } from "./notificationService.js";

const buildPartyPagination = async (modelName, query, include, searchFields) => {
  const { page, limit, skip } = parsePagination(query);
  const search = query.search;
  const where = search
    ? {
        OR: searchFields.map((field) => ({
          [field]: { contains: search, mode: "insensitive" },
        })),
      }
    : {};

  const [rows, total] = await Promise.all([
    prisma[modelName].findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include,
    }),
    prisma[modelName].count({ where }),
  ]);

  return { rows, pagination: { page, limit, total } };
};

export const listCustomers = async (query) =>
  buildPartyPagination("customer", query, {
    _count: {
      select: { sales: true, ledgers: true },
    },
  }, ["fullName", "phone", "email"]);

export const getCustomerById = async (id) => {
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      sales: {
        orderBy: { saleDate: "desc" },
        take: 10,
      },
      ledgers: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!customer) {
    throw new ApiError(404, "Customer not found");
  }

  return customer;
};

export const createCustomer = async (payload) => {
  const customer = await prisma.customer.create({
    data: {
      fullName: payload.fullName,
      phone: normalizeNullable(payload.phone),
      email: normalizeNullable(payload.email),
      address: normalizeNullable(payload.address),
      openingDue: payload.openingDue ?? 0,
    },
  });

  await queueNotification({
    type: "NEW_CUSTOMER",
    title: "New customer added",
    message: `${customer.fullName} was added to the customer registry.`,
    link: "/customers",
  });

  return customer;
};

export const updateCustomer = async (id, payload) => {
  await getCustomerById(id);

  return prisma.customer.update({
    where: { id },
    data: {
      fullName: payload.fullName,
      phone: normalizeNullable(payload.phone),
      email: normalizeNullable(payload.email),
      address: normalizeNullable(payload.address),
      openingDue: payload.openingDue,
    },
  });
};

export const getCustomerLedger = async (customerId) => {
  await getCustomerById(customerId);

  const rows = await prisma.customerLedger.findMany({
    where: { customerId },
    include: {
      sale: true,
      payment: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return rows;
};

export const receiveCustomerPayment = async ({ customerId, accountId, amount, note }) => {
  const customer = await getCustomerById(customerId);

  const lastEntry = await prisma.customerLedger.findFirst({
    where: { customerId },
    orderBy: { createdAt: "desc" },
  });

  const nextBalance = Number(lastEntry?.balance ?? customer.openingDue ?? 0) - Number(amount);

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        accountId,
        customerId,
        referenceType: "CUSTOMER_DUE",
        direction: "IN",
        paymentMethod: "CASH",
        amount,
        note: normalizeNullable(note),
      },
    });

    await tx.customerLedger.create({
      data: {
        customerId,
        paymentId: payment.id,
        debit: 0,
        credit: amount,
        balance: nextBalance,
        note: normalizeNullable(note) ?? "Customer payment collection",
      },
    });

    await tx.account.update({
      where: { id: accountId },
      data: {
        currentBalance: {
          increment: amount,
        },
      },
    });

    return payment;
  });
};

export const listSuppliers = async (query) =>
  buildPartyPagination("supplier", query, {
    _count: {
      select: { purchases: true, ledgers: true },
    },
  }, ["companyName", "contactName", "phone", "email"]);

export const getSupplierById = async (id) => {
  const supplier = await prisma.supplier.findUnique({
    where: { id },
    include: {
      purchases: {
        orderBy: { purchaseDate: "desc" },
        take: 10,
      },
      ledgers: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!supplier) {
    throw new ApiError(404, "Supplier not found");
  }

  return supplier;
};

export const createSupplier = async (payload) =>
  prisma.supplier.create({
    data: {
      companyName: payload.companyName,
      contactName: normalizeNullable(payload.contactName),
      phone: normalizeNullable(payload.phone),
      email: normalizeNullable(payload.email),
      address: normalizeNullable(payload.address),
      openingDue: payload.openingDue ?? 0,
    },
  });

export const updateSupplier = async (id, payload) => {
  await getSupplierById(id);

  return prisma.supplier.update({
    where: { id },
    data: {
      companyName: payload.companyName,
      contactName: normalizeNullable(payload.contactName),
      phone: normalizeNullable(payload.phone),
      email: normalizeNullable(payload.email),
      address: normalizeNullable(payload.address),
      openingDue: payload.openingDue,
    },
  });
};

export const getSupplierLedger = async (supplierId) => {
  await getSupplierById(supplierId);

  return prisma.supplierLedger.findMany({
    where: { supplierId },
    include: {
      purchase: true,
      payment: true,
    },
    orderBy: { createdAt: "asc" },
  });
};

export const paySupplierDue = async ({ supplierId, accountId, amount, note }) => {
  const supplier = await getSupplierById(supplierId);

  const lastEntry = await prisma.supplierLedger.findFirst({
    where: { supplierId },
    orderBy: { createdAt: "desc" },
  });

  const nextBalance = Number(lastEntry?.balance ?? supplier.openingDue ?? 0) - Number(amount);

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        accountId,
        supplierId,
        referenceType: "SUPPLIER_DUE",
        direction: "OUT",
        paymentMethod: "CASH",
        amount,
        note: normalizeNullable(note),
      },
    });

    await tx.supplierLedger.create({
      data: {
        supplierId,
        paymentId: payment.id,
        debit: 0,
        credit: amount,
        balance: nextBalance,
        note: normalizeNullable(note) ?? "Supplier payment",
      },
    });

    await tx.account.update({
      where: { id: accountId },
      data: {
        currentBalance: {
          decrement: amount,
        },
      },
    });

    return payment;
  });
};
