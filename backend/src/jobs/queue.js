import { Queue } from "bullmq";
import { getRedis } from "../config/redis.js";

const queueRegistry = new Map();

export const getQueue = (name) => {
  if (queueRegistry.has(name)) {
    return queueRegistry.get(name);
  }

  const connection = getRedis();
  if (!connection) {
    return null;
  }

  const queue = new Queue(name, { connection });
  queueRegistry.set(name, queue);
  return queue;
};

export const queueNames = {
  email: "email-jobs",
  notification: "notification-jobs",
};

