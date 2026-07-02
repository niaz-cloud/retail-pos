import fs from "node:fs";
import path from "node:path";
import pino from "pino";
import { env } from "./env.js";

const logDir = path.resolve(process.cwd(), "logs");
fs.mkdirSync(logDir, { recursive: true });

const today = new Date().toISOString().slice(0, 10);
const destination = pino.destination({
  dest: path.join(logDir, `retail-pos-${today}.log`),
  mkdir: true,
  sync: false,
});

export const logger = pino(
  {
    level: env.logLevel,
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "password",
        "passwordHash",
        "token",
        "resetToken",
      ],
      censor: "[REDACTED]",
    },
    base: {
      service: "retail-pos-backend",
      env: env.nodeEnv,
    },
  },
  pino.multistream([{ stream: process.stdout }, { stream: destination }]),
);

