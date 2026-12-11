import { DurableObject } from "cloudflare:workers";

const PORT = 3000;
const SLEEP_AFTER_MS = 10 * 60 * 1000; // stop the container after 10 idle minutes

export class AppContainer extends DurableObject {
  starting;
  ready = false;

  constructor(ctx, env) {
    super(ctx, env);
    const container = ctx.container;
    if (container?.running) {
      // Restore the idle timer if this object restarted while the container kept running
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
    if (!container.running) {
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
    }
    await container.setInactivityTimeout(SLEEP_AFTER_MS);

    // The container needs time to boot and load the face models
    const port = container.getTcpPort(PORT);
    for (let attempt = 0; attempt < 240; attempt++) {
      try {
        const response = await port.fetch("http://container/api/health", {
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
      await scheduler.wait(500);
    }
    throw new Error("The app did not start in time");
  }
}

export default {
  async fetch(request, env) {
    return env.APP.getByName("main").fetch(request);
  },
};