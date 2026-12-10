import { DurableObject } from "cloudflare:workers";

interface Env {
  APP_CONTAINER: DurableObjectNamespace<AppContainer>;
  KVVIP_DB: D1Database;
  D1_PROXY_TOKEN: string;
  [key: string]: unknown;
}

const APP_INSTANCE = "kuvvipgate-app";
const APP_PORT = 5000;
const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;
const D1_PROXY_PATH = "/__internal/d1";

function safeTokenEqual(expected: string, actual: string): boolean {
  const encoder = new TextEncoder();
  const left = encoder.encode(expected);
  const right = encoder.encode(actual);
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) {
    difference |= left[index] ^ right[index];
  }
  return difference === 0;
}

async function handleD1Proxy(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Not found", { status: 404 });
  }

  const suppliedToken = request.headers.get("x-kvvip-d1-token") ?? "";
  if (!env.D1_PROXY_TOKEN || !safeTokenEqual(env.D1_PROXY_TOKEN, suppliedToken)) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const body = (await request.json()) as {
      sql?: unknown;
      params?: unknown;
      method?: unknown;
    };
    if (
      typeof body.sql !== "string" ||
      !Array.isArray(body.params) ||
      !["all", "get", "run", "values"].includes(String(body.method))
    ) {
      return Response.json({ error: "Invalid D1 proxy request" }, { status: 400 });
    }

    const statement = env.KVVIP_DB.prepare(body.sql).bind(...body.params);
    if (body.method === "run") {
      const result = await statement.run();
      return Response.json({
        rows: {
          changes: result.meta.changes,
          lastInsertRowid: result.meta.last_row_id,
        },
      });
    }

    if (body.method === "get") {
      const result = await statement.first<Record<string, unknown>>();
      return Response.json({ rows: result ? Object.values(result) : undefined });
    }

    const result = await statement.all<Record<string, unknown>>();
    return Response.json({
      rows: result.results.map((row) => Object.values(row)),
    });
  } catch (error) {
    console.error("K-VVIP D1 proxy query failed", error);
    return Response.json({ error: "Database query failed" }, { status: 500 });
  }
}

export class AppContainer extends DurableObject<Env> {
  private starting: Promise<void> | undefined;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    if (ctx.container.running) {
      void ctx.blockConcurrencyWhile(() =>
        ctx.container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS),
      );
    }
  }

  async fetch(request: Request): Promise<Response> {
    try {
      this.starting ??= this.startAndWaitForPort().finally(() => {
        this.starting = undefined;
      });
      await this.starting;

      const url = new URL(request.url);
      url.protocol = "http:";
      url.hostname = "container";
      const forwarded = new Request(url, request);
      forwarded.headers.delete("host");
      return await this.ctx.container.getTcpPort(APP_PORT).fetch(forwarded);
    } catch (error) {
      console.error("kuvvipgate application startup failed", error);
      return new Response(
        "K-VVIP backend is not ready yet. Check the Cloudflare Container logs and required application configuration.",
        {
          status: 503,
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "cache-control": "no-store",
            "retry-after": "30",
          },
        },
      );
    }
  }

  private async startAndWaitForPort(): Promise<void> {
    const container = this.ctx.container;
    if (!container.running) {
      const runtimeEnv: Record<string, string> = {
        NODE_ENV: "production",
        PORT: String(APP_PORT),
        HOST: "0.0.0.0",
      };

      for (const [key, value] of Object.entries(this.env)) {
        if (typeof value === "string") runtimeEnv[key] = value;
      }

      container.start({
        image: container.images.app,
        instance: "basic",
        enableInternet: true,
        env: runtimeEnv,
      });
    }

    await container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS);
    const port = container.getTcpPort(APP_PORT);
    let lastError: unknown;

    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        const response = await port.fetch("http://container/", {
          signal: AbortSignal.timeout(1000),
        });
        await response.body?.cancel();
        if (response.status < 500) return;
        lastError = new Error(`Application readiness returned HTTP ${response.status}`);
      } catch (error) {
        lastError = error;
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }

    throw new Error("K-VVIP application did not become ready on port 5000", {
      cause: lastError,
    });
  }
}

export default {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const url = new URL(request.url);
    if (url.pathname === D1_PROXY_PATH) {
      return handleD1Proxy(request, env);
    }
    return env.APP_CONTAINER.getByName(APP_INSTANCE).fetch(request);
  },

  scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): void {
    ctx.waitUntil(
      (async () => {
        try {
          const response = await env.APP_CONTAINER.getByName(APP_INSTANCE).fetch(
            new Request("https://internal.invalid/"),
          );
          await response.body?.cancel();
        } catch (error) {
          console.error("K-VVIP scheduled warm-up skipped", error);
        }
      })(),
    );
  },
};
