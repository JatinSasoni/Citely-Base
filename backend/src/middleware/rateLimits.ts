import { rateLimit } from "express-rate-limit";
import type { Request, Response } from "express";
import { RedisStore, type RedisReply } from "rate-limit-redis";
import { redis } from "../lib/queue.js";

/*
 * The counters live in Redis, not in the API's memory, so:
 *  - every API container shares the same counts (2 containers ≠ double the limit)
 *  - a restart doesn't reset them
 */
const redisStore = (prefix: string) =>
  new RedisStore({
    prefix,
    sendCommand: (command: string, ...args: string[]) =>
      redis.call(command, ...args) as Promise<RedisReply>,
  });

type LimiterOptions = {
  name: string; // Redis key prefix, e.g. "login:ip"
  windowMs: number;
  limit: number;
  message: string;
  key?: (req: Request) => string; // what to count by; default = the visitor's IP
  onlyFailures?: boolean; // count only failed requests (status ≥ 400)
};

// One way to build every limiter: Redis-backed, standard RateLimit headers,
// and the API's usual error shape { error: { code, message } }.
function limiter({ name, windowMs, limit, message, key, onlyFailures = false }: LimiterOptions) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    store: redisStore(`rl:${name}:`),
    skipSuccessfulRequests: onlyFailures,
    // Only pass keyGenerator when we have one: passing `undefined` would replace the
    // library's default (the client IP) with nothing.
    ...(key ? { keyGenerator: key } : {}),
    handler: (_req: Request, res: Response) => {
      res.status(429).json({ error: { code: "RATE_LIMITED", message } });
    },
  });
}

const MINUTE = 60_000;
const byEmail = (req: Request) => (req.body as { email: string }).email;

// Same error shape as the rest of the API: { error: { code, message } }
const tooMany = (_req: Request, res: Response) => {
  res.status(429).json({
    error: {
      code: "RATE_LIMITED",
      message: "Too many questions. Please wait a moment and try again.",
    },
  });
};

// One visitor (by IP): 10 questions a minute.
export const widgetVisitorLimit = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: "draft-7", // tells clients how long to wait (RateLimit headers)
  legacyHeaders: false,
  store: redisStore("rl:widget:ip:"),
  handler: tooMany,
});

// One widget key, all visitors together: 60 questions a minute.
// Stops a single website (or someone abusing its key from many IPs) from flooding us.
export const widgetKeyLimit = rateLimit({
  windowMs: 60_000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  store: redisStore("rl:widget:key:"),
  keyGenerator: (req) => (req.body as { key: string }).key, // runs after validate(), so key exists
  handler: tooMany,
});

// "Forgot password" sends emails, so limit it: per IP, and per target email address
// (stops someone flooding a victim's inbox from many IPs).
const tooManyResets = (_req: Request, res: Response) => {
  res.status(429).json({
    error: { code: "RATE_LIMITED", message: "Too many reset requests. Please try again later." },
  });
};

export const forgotPasswordIpLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  store: redisStore("rl:forgot:ip:"),
  handler: tooManyResets,
});

export const forgotPasswordEmailLimit = rateLimit({
  windowMs: 60 * 60_000,
  limit: 3, // 3 reset emails per address per hour
  standardHeaders: "draft-7",
  legacyHeaders: false,
  store: redisStore("rl:forgot:email:"),
  keyGenerator: (req) => (req.body as { email: string }).email, // after validate(): lowercased
  handler: tooManyResets,
});

/* ---------- Sign-in and account routes ---------- */

const SLOW_DOWN = "Too many attempts. Please wait a few minutes and try again.";

export const loginIpLimit = limiter({
  name: "login:ip",
  windowMs: 15 * MINUTE,
  limit: 20,
  message: SLOW_DOWN,
});

// Only FAILED logins count, so a person who types the right password is never blocked by this.
export const loginEmailLimit = limiter({
  name: "login:email",
  windowMs: 15 * MINUTE,
  limit: 5,
  message: SLOW_DOWN,
  key: byEmail,
  onlyFailures: true,
});

export const registerLimit = limiter({
  name: "register:ip",
  windowMs: 60 * MINUTE,
  limit: 5,
  message: "Too many new accounts from this network. Please try again later.",
});

export const googleLoginLimit = limiter({
  name: "google:ip",
  windowMs: 15 * MINUTE,
  limit: 20,
  message: SLOW_DOWN,
});

export const resetPasswordLimit = limiter({
  name: "reset:ip",
  windowMs: 15 * MINUTE,
  limit: 10,
  message: SLOW_DOWN,
});

export const refreshLimit = limiter({
  name: "refresh:ip",
  windowMs: MINUTE,
  limit: 60, // generous: several open tabs each refresh
  message: SLOW_DOWN,
});

export const invitationLimit = limiter({
  name: "invite:ip",
  windowMs: 15 * MINUTE,
  limit: 30,
  message: SLOW_DOWN,
});
