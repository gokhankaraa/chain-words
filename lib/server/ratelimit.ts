import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { redisConfig } from "./redis";

const PER_MINUTE = Number(process.env.RATE_LIMIT_PER_MINUTE) || 60;

let limiter: Ratelimit | null = null;

function getLimiter(): Ratelimit {
  if (!limiter) {
    limiter = new Ratelimit({
      // Ratelimit kendi script yanıtlarını çözdüğü için varsayılan ayarlı ayrı istemci.
      redis: new Redis(redisConfig()),
      limiter: Ratelimit.slidingWindow(PER_MINUTE, "1 m"),
      prefix: "ratelimit",
      ephemeralCache: new Map(),
    });
  }
  return limiter;
}

/** İstemci IP'si. Vercel x-forwarded-for / x-real-ip başlıklarını kendisi yazar. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** Limit aşıldıysa 429 yanıtı döner, aşılmadıysa null. */
export async function rateLimit(request: Request): Promise<Response | null> {
  const { success, reset } = await getLimiter().limit(`ip:${clientIp(request)}`);
  if (success) return null;
  const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
  return Response.json(
    { error: "RATE_LIMITED", message: "Çok fazla istek gönderdin, biraz bekle." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}
