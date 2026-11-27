import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Request, Response, NextFunction, RequestHandler } from "express";
import multer from "multer";
import { badRequest } from "./httpError.js";

const UPLOAD_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "uploads");
export const COVERS_DIR = path.join(UPLOAD_ROOT, "covers");
export const EBOOKS_DIR = path.join(UPLOAD_ROOT, "ebooks");

// Cloudflare's free plan rejects request bodies over 100MB, so nothing larger can arrive anyway.
const MAX_FILE_BYTES = 100 * 1024 * 1024;
const COVER_TYPES = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
const BOOK_TYPES = [".epub", ".pdf"];

export async function ensureUploadDirs(): Promise<void> {
  await Promise.all([COVERS_DIR, EBOOKS_DIR].map((dir) => fs.mkdir(dir, { recursive: true })));
}

/** Multer for a `cover` image plus one book file under `bookField`, stored under random names. */
export function bookUpload(bookField: string): RequestHandler {
  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, file, cb) => cb(null, file.fieldname === "cover" ? COVERS_DIR : EBOOKS_DIR),
      filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: MAX_FILE_BYTES, files: 2 },
    fileFilter: (_req, file, cb) => {
      const allowed = file.fieldname === "cover" ? COVER_TYPES : BOOK_TYPES;
      const ext = path.extname(file.originalname).toLowerCase();
      if (allowed.includes(ext)) cb(null, true);
      else cb(badRequest(`Chỉ chấp nhận file ${allowed.join(", ")}`));
    },
  });
  return upload.fields([
    { name: "cover", maxCount: 1 },
    { name: bookField, maxCount: 1 },
  ]);
}

/** Deletes this request's uploads if it ends in an error, whichever middleware rejected it. */
export function discardUploadsOnError(req: Request, res: Response, next: NextFunction): void {
  res.on("finish", () => {
    if (res.statusCode < 400 || !req.files) return;
    for (const list of Object.values(req.files as Record<string, Express.Multer.File[]>)) {
      for (const file of list) void removeFile(file.path);
    }
  });
  next();
}

export function uploadedFile(req: Request, field: string): Express.Multer.File | undefined {
  return (req.files as Record<string, Express.Multer.File[]> | undefined)?.[field]?.[0];
}

/** Shared placeholder a record can point at; never deleted. */
const DEFAULT_COVER = "default-cover.jpg";

/** Removes a book's stored files once its record no longer points at them. */
export async function removeBookFiles({ cover, book }: { cover?: string; book?: string }): Promise<void> {
  await Promise.all([
    cover && cover !== DEFAULT_COVER ? removeFile(path.join(COVERS_DIR, cover)) : undefined,
    book ? removeFile(path.join(EBOOKS_DIR, book)) : undefined,
  ]);
}

/** Missing files are fine; other failures are logged, since the DB is already consistent by now. */
export async function removeFile(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") console.error(`Không xóa được file ${filePath}:`, err);
  }
}
