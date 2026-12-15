import { DurableObject } from "cloudflare:workers";
import loginHtml from "./login.html";
import loginCss from "./login.css";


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

const SESSION_DAYS = 7;
const encoder = new TextEncoder();

function hmacKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function toHex(buffer) {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex) {
  const bytes = new Uint8Array(Math.floor(hex.length / 2));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function createSession(env) {
    const expires = String(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    const signature = await crypto.subtle.sign(
        "HMAC",
        await hmacKey(env.SESSION_SECRET),
        encoder.encode(expires)
    );
    return `${expires}.${toHex(signature)}`;
}

function loginPage(error = "", status = 200) {
    const html = loginHtml
        .replace("/*STYLES*/", () => loginCss)
        .replace("<!--ERROR-->", error ? `<p class="error" role="alert">${error}</p>` : "");
  
    return new Response(html, {
        status,
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
}

async function hasValidSession(request, env) {
    const cookies = request.headers.get("cookie") ?? "";
    const match = cookies.match(/(?:^|;\s*)session=([^;]+)/);
    if (!match) return false;

    const [expires, signature] = match[1].split(".");
    if (!/^\d+$/.test(expires ?? "") || !/^[0-9a-f]+$/.test(signature ?? "")) return false;
    if (Number(expires) < Date.now()) return false;

    return crypto.subtle.verify(
        "HMAC",
        await hmacKey(env.SESSION_SECRET),
        fromHex(signature),
        encoder.encode(expires)
    );
}

async function handleLogin(request, env) {
    const form = await request.formData();
    const correct =
      form.get("username") === env.SITE_USER && form.get("password") === env.SITE_PASSWORD;
  
    if (!correct) {
        await scheduler.wait(1000); 
        return loginPage("Wrong username or password.", 401);
    }
  
    const maxAge = SESSION_DAYS * 24 * 60 * 60;
    return new Response(null, {
        status: 303,
        headers: {
            Location: "/",
            "Set-Cookie": `session=${await createSession(env)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`,
        },
    });
}

function handleLogout() {
    return new Response(null, {
      status: 303,
      headers: {
        Location: "/login",
        "Set-Cookie": "session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
      },
    });
}

export default {
    async fetch(request, env) {
        const app = () => env.APP.getByName("main").fetch(request);
    
        if (!env.SITE_USER || !env.SITE_PASSWORD) return app();
    
        if (!env.SESSION_SECRET) {
            return new Response("Login is not set up: SESSION_SECRET is missing.", { status: 500 });
        }
    
        const url = new URL(request.url);
    
        if (url.pathname === "/login") {
            return request.method === "POST" ? handleLogin(request, env) : loginPage();
        }
        if (url.pathname === "/logout") return handleLogout();
    
        if (!(await hasValidSession(request, env))) {
            if (request.method === "GET" && !url.pathname.startsWith("/api/")) {
            return Response.redirect(new URL("/login", url).toString(), 302);
            }
            return new Response("Login required", { status: 401 });
        }
    
        return app();
    },
  };
