import { prisma } from "../prisma/client.js";
import { getQueue, queueNames } from "../jobs/queue.js";

export const createNotification = async (payload) =>
  prisma.notification.create({
    data: {
      userId: payload.userId ?? null,
      outletId: payload.outletId ?? null,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      link: payload.link ?? null,
      metadata: payload.metadata ?? null,
    },
  });

export const queueNotification = async (payload) => {
  const queue = getQueue(queueNames.notification);
  if (queue) {
    await queue.add("notify", payload, {
      attempts: 3,
      removeOnComplete: 100,
      removeOnFail: 100,
    });
    return;
  }

  await createNotification(payload);
};

export const deliverNotificationJob = async (job) => {
  const payload = job.data ?? job;
  await createNotification(payload);
};

export const listNotifications = async (user, query) => {
  const limit = Math.min(Number(query.limit ?? 20), 50);
  const audience = [{ userId: user.id }, ...(user.outletId ? [{ outletId: user.outletId }] : [])];
  const notifications = await prisma.notification.findMany({
    where: {
      OR: audience,
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  const unreadCount = await prisma.notification.count({
    where: {
      OR: audience,
      isRead: false,
    },
  });

  return {
    rows: notifications,
    meta: {
      limit,
      unreadCount,
    },
  };
};

export const markNotificationRead = async (id, user) => {
  const audience = [{ userId: user.id }, ...(user.outletId ? [{ outletId: user.outletId }] : [])];
  const notification = await prisma.notification.findFirst({
    where: {
      id,
      OR: audience,
    },
  });

  if (!notification) {
    return null;
  }

  return prisma.notification.update({
    where: { id },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });
};

export const markAllNotificationsRead = async (user) =>
  prisma.notification.updateMany({
    where: {
      OR: [{ userId: user.id }, ...(user.outletId ? [{ outletId: user.outletId }] : [])],
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });
