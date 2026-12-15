import { DurableObject } from "cloudflare:workers";

const PORT = 3000;
const SLEEP_AFTER_MS = 10 * 60 * 1000; 

export class AppContainer extends DurableObject {
  starting;
  ready = false;

  constructor(ctx, env) {
    super(ctx, env);
    const container = ctx.container;
    if (container?.running) {
        void ctx.blockConcurrencyWhile(() =>
            container.setInactivityTimeout(SLEEP_AFTER_MS)
        );
    }
  }

  async fetch(request) {
    const container = this.ctx.container;
    if (!this.ready || !container.running) {
        this.starting ??= this.startAndWait().finally(() => {
            this.starting = undefined;
        });
        await this.starting;
    }

    const url = new URL(request.url);
    url.protocol = "http:";
    url.host = "container";
    const forwarded = new Request(url, request);
    forwarded.headers.delete("host");
    return container.getTcpPort(PORT).fetch(forwarded);
  }

  async startAndWait() {
    this.ready = false;
    const container = this.ctx.container;
    const version = this.env.CF_VERSION_METADATA?.id ?? "unknown";

    if (container.running) {
        const startedBy = await this.ctx.storage.get("startedByVersion");
        if (startedBy !== version) {
            await container.destroy();
        }
    }

    for (let attempt = 0; attempt < 240; attempt++) {
      if (!container.running) {
        try {
          container.start({
            image: container.images.base,
            instance: "standard-1",
            enableInternet: true,
            env: {
              DATABASE_URL: this.env.DATABASE_URL,
              R2_ACCOUNT_ID: this.env.R2_ACCOUNT_ID,
              R2_ACCESS_KEY_ID: this.env.R2_ACCESS_KEY_ID,
              R2_SECRET_ACCESS_KEY: this.env.R2_SECRET_ACCESS_KEY,
              R2_BUCKET: this.env.R2_BUCKET,
            },
          });
          await this.ctx.storage.put("startedByVersion", version);
          await container.setInactivityTimeout(SLEEP_AFTER_MS);
        } catch {
          // starting can fail briefly right after the old container stopped
        }
      } else {
        try {
          const response = await container
            .getTcpPort(PORT)
            .fetch("http://container/api/health", {
              signal: AbortSignal.timeout(2000),
            });
          await response.body?.cancel();
          if (response.status < 500) {
            this.ready = true;
            return;
          }
        } catch {
          // not listening yet, try again
        }
      }
      await scheduler.wait(500);
    }
    throw new Error("The app did not start in time");
  }
}

function isAuthorized(request, env) {
    if (!env.SITE_USER || !env.SITE_PASSWORD) return true;

    const header = request.headers.get("authorization") ?? "";
    if (!header.startsWith("Basic ")) return false;

    let decoded;
    try {
        decoded = atob(header.slice(6));
    } catch {
        return false;
    }
    const separator = decoded.indexOf(":");
    return (
        decoded.slice(0, separator) === env.SITE_USER &&
        decoded.slice(separator + 1) === env.SITE_PASSWORD
  );
}

export default {
  async fetch(request, env) {
    if (!isAuthorized(request, env)) {
        return new Response("Login required", {
            status: 401,
            headers: { "WWW-Authenticate": 'Basic realm="Face Search"' },
        });
    }
    return env.APP.getByName("main").fetch(request);
  },
};