import jwt, { type SignOptions } from "jsonwebtoken";
import config from "../config/config.js";

// Reader and unsubscribe tokens share JWT_SECRET, so a valid signature alone must not make an admin.
const PURPOSE = "admin";

export function signAdminToken(): string {
  return jwt.sign({ purpose: PURPOSE }, config.jwtSecret, { expiresIn: config.jwtExpiresIn as SignOptions["expiresIn"] });
}

export function isAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    return typeof decoded === "object" && decoded.purpose === PURPOSE;
  } catch {
    return false;
  }
}
