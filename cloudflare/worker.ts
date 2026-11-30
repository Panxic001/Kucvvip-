import { DurableObject } from "cloudflare:workers";

interface Env {
  APP_CONTAINER: DurableObjectNamespace<AppContainer>;
  [key: string]: unknown;
}

const APP_INSTANCE = "kuvvipgate-app";
const APP_PORT = 5000;
const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;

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
        "Kuvvipgate backend is not ready yet. Configure the required application secrets (including DATABASE_URL and SENDGRID_API_KEY) in Cloudflare Worker Settings > Variables and Secrets, then try again.",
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

      // Pass configured Worker variables/secrets into the Node container.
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

    throw new Error("Kuvvipgate application did not become ready on port 5000", {
      cause: lastError,
    });
  }
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return env.APP_CONTAINER.getByName(APP_INSTANCE).fetch(request);
  },

  // Keep the single application instance warm for the existing in-process jobs.
  // Startup errors are logged but do not make the scheduled Worker invocation fail.
  scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): void {
    ctx.waitUntil(
      (async () => {
        try {
          const response = await env.APP_CONTAINER.getByName(APP_INSTANCE).fetch(
            new Request("https://internal.invalid/"),
          );
          await response.body?.cancel();
        } catch (error) {
          console.error("kuvvipgate scheduled warm-up skipped", error);
        }
      })(),
    );
  },
};
