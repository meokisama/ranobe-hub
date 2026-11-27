import type { Request, Response, NextFunction } from "express";
import { isAdminToken } from "../utils/adminToken.js";

export const isAdminRequest = (req: Request): boolean => isAdminToken(req.header("x-admin-token"));

export default function adminAuth(req: Request, res: Response, next: NextFunction): void {
  if (isAdminRequest(req)) return next();
  res.status(401).json({ msg: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn" });
}
