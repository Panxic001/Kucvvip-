import { drizzle } from "drizzle-orm/sqlite-proxy";
import * as schema from "@shared/schema";

type ProxyResult = { rows: unknown[] };

const proxyUrl: string = process.env.D1_PROXY_URL ?? "";
const proxyToken: string = process.env.D1_PROXY_TOKEN ?? "";

if (!proxyUrl || !proxyToken) {
  throw new Error("D1_PROXY_URL and D1_PROXY_TOKEN must be configured for the Cloudflare D1 database.");
}

async function executeD1(
  sql: string,
  params: unknown[],
  method: "all" | "get" | "run" | "values",
): Promise<ProxyResult> {
  const response = await fetch(proxyUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-kvvip-d1-token": proxyToken,
    },
    body: JSON.stringify({ sql, params, method }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Cloudflare D1 query failed (${response.status}): ${message}`);
  }

  return (await response.json()) as ProxyResult;
}

export async function executeD1Batch(
  queries: Array<{ sql: string; params: unknown[] }>,
): Promise<void> {
  const response = await fetch(proxyUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-kvvip-d1-token": proxyToken,
    },
    body: JSON.stringify({ method: "batch", queries }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error("Cloudflare D1 batch failed (" + response.status + "): " + message);
  }
}

export const db = drizzle(
  async (sql, params, method) => executeD1(sql, params, method),
  { schema },
);
