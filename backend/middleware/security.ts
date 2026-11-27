import type { Request } from "express";
import jwt from "jsonwebtoken";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import config from "../config/config.js";

// Behind Cloudflare req.ip is the edge or the local proxy, so keying on it puts every visitor in one bucket.
// CF-Connecting-IP can be forged by anyone who reaches the VPS without going through Cloudflare.
function clientKey(req: Request): string {
  return ipKeyGenerator(req.header("cf-connecting-ip") ?? req.ip ?? "");
}

function isAdmin(req: Request): boolean {
  const token = req.header("x-admin-token");
  if (!token) return false;
  try {
    jwt.verify(token, config.JWT_SECRET);
    return true;
  } catch {
    return false;
  }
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
  skip: isAdmin,
  message: { msg: "Quá nhiều request từ IP này, vui lòng thử lại sau 15 phút." },
});

export const loginLimiter = rateLimit({
  ...shared,
  max: 5,
  message: { msg: "Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút." },
});
