import type { Request, Response, NextFunction } from "express";
import multer from "multer";
import { HttpError } from "../utils/httpError.js";

const FIELD_LABELS: Record<string, string> = { name: "Tên", hakoId: "Hako ID", email: "Email" };

const MULTER_MESSAGES: Partial<Record<multer.ErrorCode, string>> = {
  LIMIT_FILE_SIZE: "File quá lớn",
  LIMIT_UNEXPECTED_FILE: "Trường file không hợp lệ",
};

/** Express 5 forwards rejected async handlers here, so controllers just throw. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const { status, msg } = describe(err);
  if (status >= 500) console.error(err);
  res.status(status).json({ msg });
}

function describe(err: unknown): { status: number; msg: string } {
  if (err instanceof HttpError) return { status: err.status, msg: err.message };
  if (err instanceof multer.MulterError) return { status: err.code === "LIMIT_FILE_SIZE" ? 413 : 400, msg: MULTER_MESSAGES[err.code] ?? err.message };

  const e = err as { type?: string; code?: number; keyValue?: Record<string, unknown> };
  // body-parser
  if (e.type === "entity.parse.failed") return { status: 400, msg: "Dữ liệu gửi lên không hợp lệ" };
  if (e.type === "entity.too.large") return { status: 413, msg: "Dữ liệu gửi lên quá lớn" };
  // MongoDB duplicate key on a unique index
  if (e.code === 11000) {
    const field = Object.keys(e.keyValue ?? {})[0];
    const label = field ? (FIELD_LABELS[field] ?? field) : "Dữ liệu";
    return { status: 409, msg: `${label} đã tồn tại` };
  }
  return { status: 500, msg: "Lỗi server" };
}

export function notFoundRoute(_req: Request, res: Response): void {
  res.status(404).json({ msg: "Không tìm thấy" });
}
