import { ApiError } from "../utils/ApiError.js";
import { getRedis } from "../config/redis.js";
import { logger } from "../config/logger.js";

const buckets = new Map();

const getClientIp = (req) => {
  const forwarded = req.headers["x-forwarded-for"];
  const rawIp = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(",")[0];
  return rawIp?.trim() || req.ip || "unknown";
};

const buildRateLimitKey = (req, keyPrefix, keyBuilder) => {
  const ip = getClientIp(req);
  const keySuffix = keyBuilder ? keyBuilder(req) : "";
  return [keyPrefix, ip, keySuffix].filter(Boolean).join(":");
};

const clearRateLimitKey = async (key) => {
  buckets.delete(key);

  const redis = getRedis();
  if (!redis) {
    return;
  }

  try {
    await redis.del(key);
  } catch (error) {
    logger.error({ err: error, key }, "Failed to clear rate limit key");
  }
};

export const createRateLimiter = ({
  keyPrefix,
  limit,
  windowMs,
  message = "Too many requests. Please try again later.",
  keyBuilder,
}) => {
  if (!keyPrefix) {
    throw new Error("keyPrefix is required for rate limiting");
  }

  return (req, res, next) => {
    const key = buildRateLimitKey(req, keyPrefix, keyBuilder);
    const redis = getRedis();
    req.rateLimit = {
      key,
      clear: () => clearRateLimitKey(key),
    };

    const applyMemoryLimiter = () => {
      const now = Date.now();
      const entry = buckets.get(key);

      if (!entry || entry.resetAt <= now) {
        buckets.set(key, {
          count: 1,
          resetAt: now + windowMs,
        });
        return next();
      }

      if (entry.count >= limit) {
        return next(new ApiError(429, message));
      }

      entry.count += 1;
      buckets.set(key, entry);
      return next();
    };

    if (!redis) {
      return applyMemoryLimiter();
    }

    return redis
      .multi()
      .incr(key)
      .pexpire(key, windowMs, "NX")
      .exec()
      .then((result) => {
        const currentCount = Number(result?.[0]?.[1] ?? 0);

        if (currentCount > limit) {
          logger.warn({ keyPrefix, key, currentCount }, "Rate limit exceeded");
          return next(new ApiError(429, message));
        }

        return next();
      })
      .catch((error) => {
        logger.error({ err: error, keyPrefix, key }, "Redis rate limiter failed, using memory fallback");
        return applyMemoryLimiter();
      });
  };
};
