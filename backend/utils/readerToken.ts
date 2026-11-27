import crypto from "node:crypto";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import type { Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/config.js";

const PURPOSE = "reader";
const IV_BYTES = 12;
const TAG_BYTES = 16;

interface ReaderTokenPayload extends JwtPayload {
  book: string;
  purpose: string;
}

/**
 * Token issued to a reader to download one specific ebook. Bound to the file name
 * (without the .epub extension) with a short expiry, so a leaked download link is
 * useless after a few minutes and one token can't open a different book.
 */
export function signReaderToken(book: string): string {
  return jwt.sign({ book, purpose: PURPOSE }, config.jwtSecret, { expiresIn: "10m" });
}

export function verifyReaderToken(token: string, book: string): ReaderTokenPayload {
  const decoded = jwt.verify(token, config.jwtSecret) as ReaderTokenPayload;
  if (decoded.purpose !== PURPOSE || decoded.book !== book) {
    throw new Error("Invalid reader token");
  }
  return decoded;
}

/**
 * Stable per-book AES-256 key derived from the server secret. Never leaves the
 * server except when handed to a reader via the (referer-gated) token endpoint.
 */
export function bookKey(book: string): Buffer {
  return crypto.createHash("sha256").update(`reader-epub:${config.jwtSecret}:${book}`).digest();
}

/**
 * Sends `filePath` as iv(12) || ciphertext || tag(16), streamed so a 100MB book is never held in memory.
 * The reader decrypts in memory (WebCrypto), so a response saved from the Network tab is not a usable .epub.
 */
export async function sendEncryptedEpub(res: Response, filePath: string, key: Buffer): Promise<void> {
  const { size } = await fs.stat(filePath);
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  res.set({ "Content-Type": "application/octet-stream", "Content-Length": String(IV_BYTES + size + TAG_BYTES), "Cache-Control": "no-store" });
  res.write(iv);
  try {
    // GCM output is the same length as its input, so Content-Length is exact.
    await pipeline(createReadStream(filePath), cipher, res, { end: false });
    res.end(cipher.getAuthTag());
  } catch (err) {
    res.destroy(err as Error);
  }
}
