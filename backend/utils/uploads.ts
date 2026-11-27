import crypto from "node:crypto";
import { createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import type { Request, Response, NextFunction, RequestHandler } from "express";
import multer from "multer";
import { badRequest, HttpError } from "./httpError.js";

const UPLOAD_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "uploads");
export const COVERS_DIR = path.join(UPLOAD_ROOT, "covers");
export const EBOOKS_DIR = path.join(UPLOAD_ROOT, "ebooks");
const PARTS_DIR = path.join(UPLOAD_ROOT, "parts");

// Cloudflare's free plan rejects request bodies over 100MB, so a book arrives in parts.
const MAX_PART_BYTES = 64 * 1024 * 1024;
const MAX_BOOK_BYTES = 500 * 1024 * 1024;
const MAX_COVER_BYTES = 20 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const COVER_TYPES = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
const BOOK_TYPES = [".epub", ".pdf"];

export async function ensureUploadDirs(): Promise<void> {
  await Promise.all([COVERS_DIR, EBOOKS_DIR, PARTS_DIR].map((dir) => fs.mkdir(dir, { recursive: true })));
  // Parts of uploads that were never finished.
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  for (const name of await fs.readdir(PARTS_DIR)) {
    const file = path.join(PARTS_DIR, name);
    if ((await fs.stat(file)).mtimeMs < dayAgo) await removeFile(file);
  }
}

/** Appends one part of a book to its temp file. `offset` must equal the bytes already stored. */
export async function receiveBookPart(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const offset = Number(req.query.offset);
  const length = Number(req.header("content-length"));
  if (!UUID.test(id) || !Number.isSafeInteger(offset) || !(length > 0)) throw badRequest("Phần tải lên không hợp lệ");
  if (length > MAX_PART_BYTES || offset + length > MAX_BOOK_BYTES) throw new HttpError(413, "File quá lớn");

  const file = path.join(PARTS_DIR, id);
  const stored = await fs.stat(file).then(
    (stat) => stat.size,
    () => 0,
  );
  if (stored !== offset) throw new HttpError(409, "Phần tải lên không đúng thứ tự");
  try {
    await pipeline(req, createWriteStream(file, { flags: "a" }));
  } catch (err) {
    // Back to the last whole part, so the client can send this one again.
    await fs.truncate(file, offset).catch(() => undefined);
    throw err;
  }
  res.json({ received: offset + length });
}

/**
 * Multer for a `cover` image, then the book sent earlier through receiveBookPart: the body's `bookUploadId` and
 * `bookFileName` become a stored file under `bookField`, as if multer had saved it.
 */
export function bookUpload(bookField: string): RequestHandler[] {
  const cover = multer({
    storage: multer.diskStorage({
      destination: COVERS_DIR,
      filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: MAX_COVER_BYTES, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (COVER_TYPES.includes(path.extname(file.originalname).toLowerCase())) cb(null, true);
      else cb(badRequest(`Chỉ chấp nhận file ${COVER_TYPES.join(", ")}`));
    },
  }).fields([{ name: "cover", maxCount: 1 }]);

  const book: RequestHandler = async (req, _res, next) => {
    const { bookUploadId, bookFileName } = (req.body ?? {}) as { bookUploadId?: unknown; bookFileName?: unknown };
    if (bookUploadId === undefined) return next();
    if (typeof bookUploadId !== "string" || !UUID.test(bookUploadId) || typeof bookFileName !== "string") throw badRequest("File sách tải lên không hợp lệ");

    const ext = path.extname(bookFileName).toLowerCase();
    if (!BOOK_TYPES.includes(ext)) throw badRequest(`Chỉ chấp nhận file ${BOOK_TYPES.join(", ")}`);

    const filename = `${crypto.randomUUID()}${ext}`;
    const dest = path.join(EBOOKS_DIR, filename);
    try {
      await fs.rename(path.join(PARTS_DIR, bookUploadId), dest);
    } catch {
      throw badRequest("Không tìm thấy file sách đã tải lên, vui lòng thử lại");
    }
    const files = ((req as { files?: unknown }).files ??= {}) as Record<string, Express.Multer.File[]>;
    files[bookField] = [{ fieldname: bookField, originalname: bookFileName, filename, path: dest } as Express.Multer.File];
    next();
  };

  return [cover, book];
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
