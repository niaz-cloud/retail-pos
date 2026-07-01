import process from "node:process";

const targetUrl = process.argv[2];
const timeoutMs = Number(process.argv[3] ?? 60000);
const intervalMs = Number(process.argv[4] ?? 2000);

if (!targetUrl) {
  console.error("Usage: node scripts/wait-for-service.mjs <url> [timeoutMs] [intervalMs]");
  process.exit(1);
}

const startedAt = Date.now();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

while (Date.now() - startedAt < timeoutMs) {
  try {
    const response = await fetch(targetUrl);

    if (response.ok) {
      console.log(`Service is ready: ${targetUrl}`);
      process.exit(0);
    }
  } catch {
    // Keep polling until timeout.
  }

  await sleep(intervalMs);
}

console.error(`Timed out waiting for service: ${targetUrl}`);
process.exit(1);
