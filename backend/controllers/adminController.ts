import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import config from "../config/config.js";
import { signAdminToken } from "../utils/adminToken.js";
import { HttpError } from "../utils/httpError.js";
import type { TypedRequest } from "../types/request.js";

export const login = async (req: TypedRequest<{ password: string }>, res: Response) => {
  if (!(await bcrypt.compare(req.body.password, config.adminPasswordHash))) throw new HttpError(401, "Mật khẩu không đúng");
  res.json({ token: signAdminToken(), expiresIn: config.jwtExpiresIn });
};

export const verify = (_req: Request, res: Response) => {
  res.json({ msg: "Token hợp lệ" });
};
