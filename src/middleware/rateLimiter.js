import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import pkg from "ioredis";
const { createClient } = pkg;
import config from "../config/index.js";

// Single shared Redis client for the gateway
const redisClient = createClient({
  host: config.redis.host,
  port: config.redis.port,
});

redisClient.on("error", (err) => {
  console.error("[RateLimiter] Redis error:", err.message);
});

// Why Redis instead of in-memory?
// If you run 3 instances of this gateway, each would have its own
// in-memory counter — a user could make 3x the allowed requests.
// Redis is a shared counter all instances read/write to.
// Like a single ticket booth serving multiple queues.

function createRateLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true, // sends RateLimit-* headers to client
    legacyHeaders: false,
    store: new RedisStore({
      sendCommand: (...args) => redisClient.call(...args),
    }),
    keyGenerator: (req) => {
      // Rate limit per user if authenticated, else per IP
      // Authenticated key: "user:42" — so a user can't bypass by switching IPs
      // Unauthenticated key: "ip:192.168.1.1"
      return req.user ? `user:${req.user.id}` : ipKeyGenerator(req);
    },
    handler: (req, res) => {
      res.status(429).json({
        status: "error",
        message,
        retryAfter: Math.ceil(windowMs / 1000), // seconds until window resets
      });
    },
  });
}

// Different limits for different threat levels
// Global — broad protection for all routes
export const globalLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute window
  max: 100, // 100 requests per minute
  message: "Too many requests, please slow down",
});

// Auth routes — stricter, brute force protection
export const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minute window
  max: 10, // only 10 attempts per 15 min
  message: "Too many auth attempts, please try again later",
});
