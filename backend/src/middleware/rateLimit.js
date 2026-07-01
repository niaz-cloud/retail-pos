import { ApiError } from "../utils/ApiError.js";

const buckets = new Map();

const getClientKey = (req, keyPrefix) => {
  const forwarded = req.headers["x-forwarded-for"];
  const rawIp = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(",")[0];
  const ip = rawIp?.trim() || req.ip || "unknown";
  return `${keyPrefix}:${ip}`;
};

export const createRateLimiter = ({
  keyPrefix,
  limit,
  windowMs,
  message = "Too many requests. Please try again later.",
}) => {
  if (!keyPrefix) {
    throw new Error("keyPrefix is required for rate limiting");
  }

  return (req, res, next) => {
    const key = getClientKey(req, keyPrefix);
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
};
