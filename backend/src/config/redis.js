import Redis from "ioredis";
import { env } from "./env.js";
import { logger } from "./logger.js";

let redisClient = null;

export const getRedis = () => {
  if (!env.redisUrl) {
    return null;
  }

  if (!redisClient) {
    redisClient = new Redis(env.redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
    });

    redisClient.on("connect", () => {
      logger.info({ target: "redis" }, "Redis connected");
    });

    redisClient.on("error", (error) => {
      logger.error({ err: error, target: "redis" }, "Redis error");
    });
  }

  return redisClient;
};

