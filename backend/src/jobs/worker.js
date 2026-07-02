import { Worker } from "bullmq";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { getRedis } from "../config/redis.js";
import { queueNames } from "./queue.js";
import { deliverEmailJob } from "../services/emailService.js";
import { deliverNotificationJob } from "../services/notificationService.js";

const connection = getRedis();

if (!connection) {
  logger.warn("Worker started without Redis. Background jobs are disabled.");
  process.exit(0);
}

const workers = [
  new Worker(queueNames.email, deliverEmailJob, { connection, concurrency: env.workerConcurrency }),
  new Worker(queueNames.notification, deliverNotificationJob, {
    connection,
    concurrency: env.workerConcurrency,
  }),
];

for (const worker of workers) {
  worker.on("completed", (job) => {
    logger.info({ jobId: job.id, queue: worker.name }, "Background job completed");
  });

  worker.on("failed", (job, error) => {
    logger.error({ jobId: job?.id, queue: worker.name, err: error }, "Background job failed");
  });
}

logger.info("Retail POS worker is running");
