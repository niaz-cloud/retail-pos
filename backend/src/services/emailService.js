import nodemailer from "nodemailer";
import { prisma } from "../prisma/client.js";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { getQueue, queueNames } from "../jobs/queue.js";

let transport = null;

const getTransport = () => {
  if (transport) {
    return transport;
  }

  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    return null;
  }

  transport = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });

  return transport;
};

const queueOrSend = async (payload) => {
  const queue = getQueue(queueNames.email);
  if (queue) {
    await queue.add("send-email", payload, {
      attempts: 3,
      removeOnComplete: 100,
      removeOnFail: 100,
    });
    return { queued: true };
  }

  await deliverEmailJob({ data: payload });
  return { queued: false };
};

export const deliverEmailJob = async (job) => {
  const payload = job.data ?? job;
  const transporter = getTransport();

  if (!transporter) {
    logger.warn({ emailTo: payload.to, subject: payload.subject }, "SMTP not configured; email skipped");
    return;
  }

  await transporter.sendMail({
    from: env.smtpFrom,
    to: payload.to,
    subject: payload.subject,
    html: payload.html,
    text: payload.text,
  });
};

export const sendPasswordResetEmail = async ({ user, resetToken }) => {
  const resetLink = `${env.appOrigin.replace(/\/+$/, "")}/forgot-password?token=${encodeURIComponent(resetToken)}`;
  return queueOrSend({
    to: user.email,
    subject: "Reset your Retail POS password",
    text: `Reset your password using this link: ${resetLink}`,
    html: `
      <h2>Password Reset Request</h2>
      <p>Hello ${user.fullName},</p>
      <p>Use the link below to reset your password. This link expires in 15 minutes.</p>
      <p><a href="${resetLink}">Reset Password</a></p>
      <p>If you did not request this, you can safely ignore this email.</p>
    `,
  });
};

export const sendWelcomeEmail = async (user) =>
  queueOrSend({
    to: user.email,
    subject: "Welcome to Retail POS",
    text: `Hello ${user.fullName}, your Retail POS account is ready.`,
    html: `
      <h2>Welcome to Retail POS</h2>
      <p>Hello ${user.fullName},</p>
      <p>Your account is now active and ready to use.</p>
      <p>Sign in at <a href="${env.appOrigin}">${env.appOrigin}</a>.</p>
    `,
  });

export const sendSaleReceiptEmail = async (saleId) => {
  const sale = await prisma.sale.findUnique({
    where: { id: saleId },
    include: {
      customer: true,
      outlet: true,
      items: { include: { product: true } },
    },
  });

  if (!sale?.customer?.email) {
    return;
  }

  const itemsHtml = sale.items
    .map(
      (item) =>
        `<li>${item.product.name} x ${item.quantity} - ${Number(item.lineTotal).toFixed(2)}</li>`,
    )
    .join("");

  await queueOrSend({
    to: sale.customer.email,
    subject: `Receipt ${sale.invoiceNo}`,
    text: `Your receipt ${sale.invoiceNo} total is ${Number(sale.grandTotal).toFixed(2)}.`,
    html: `
      <h2>Sales Receipt</h2>
      <p>Outlet: ${sale.outlet?.name ?? env.companyName}</p>
      <p>Invoice: ${sale.invoiceNo}</p>
      <ul>${itemsHtml}</ul>
      <p><strong>Grand Total:</strong> ${Number(sale.grandTotal).toFixed(2)}</p>
    `,
  });
};

export const sendPurchaseNotificationEmail = async ({ to, referenceNo, supplierName, grandTotal }) =>
  queueOrSend({
    to,
    subject: `Purchase completed: ${referenceNo}`,
    text: `Purchase ${referenceNo} for ${supplierName} total ${grandTotal}.`,
    html: `
      <h2>Purchase Completed</h2>
      <p>Reference: <strong>${referenceNo}</strong></p>
      <p>Supplier: ${supplierName}</p>
      <p>Total: ${grandTotal}</p>
    `,
  });

export const sendLowStockAlertEmail = async ({ to, outletName, items }) =>
  queueOrSend({
    to,
    subject: `Low stock alert for ${outletName}`,
    text: `Low stock detected for ${items.length} item(s) at ${outletName}.`,
    html: `
      <h2>Low Stock Alert</h2>
      <p>Outlet: ${outletName}</p>
      <ul>${items
        .map((item) => `<li>${item.product} - qty ${item.quantity}, reorder at ${item.reorderLevel}</li>`)
        .join("")}</ul>
    `,
  });

