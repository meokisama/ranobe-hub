import type { Request } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { isAdminRequest } from "./adminAuth.js";

// Behind Cloudflare req.ip is the edge or the local proxy, so keying on it puts every visitor in one bucket.
// CF-Connecting-IP can be forged by anyone who reaches the VPS without going through Cloudflare.
function clientKey(req: Request): string {
  return ipKeyGenerator(req.header("cf-connecting-ip") ?? req.ip ?? "");
}

const shared = {
  windowMs: 15 * 60 * 1000,
  keyGenerator: clientKey,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
} as const;

export const apiLimiter = rateLimit({
  ...shared,
  max: 100,
  skip: isAdminRequest,
  message: { msg: "Quá nhiều request từ IP này, vui lòng thử lại sau 15 phút." },
});

export const loginLimiter = rateLimit({
  ...shared,
  max: 5,
  skipSuccessfulRequests: true,
  message: { msg: "Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút." },
});
