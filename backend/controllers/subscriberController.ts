import type { Request, Response } from "express";
import Subscriber from "../models/Subscriber.js";
import { sendEmails } from "../utils/mailer.js";
import { buildAdminNotifyEmail, buildConfirmationEmail, buildNewBookEmail, type EmailPayload } from "../utils/emailTemplates.js";
import { verifyUnsubscribeToken } from "../utils/unsubscribeToken.js";
import { badRequest, notFound } from "../utils/httpError.js";
import type { TypedRequest } from "../types/request.js";

export const subscribe = async (req: TypedRequest<{ email: string }>, res: Response) => {
  const { email } = req.body;
  const existing = await Subscriber.findOne({ email });
  if (existing?.isActive) throw badRequest("Email này đã được đăng ký trước đó");

  const reactivated = Boolean(existing);
  if (existing) {
    existing.isActive = true;
    await existing.save();
  } else {
    await Subscriber.create({ email });
  }

  const emails = [buildConfirmationEmail(email, reactivated), buildAdminNotifyEmail(email)].filter((e): e is EmailPayload => e !== null);
  sendEmails(emails);
  res.status(reactivated ? 200 : 201).json({ msg: "Đăng ký thành công" });
};

export const unsubscribe = async (req: Request, res: Response) => {
  let email: string;
  try {
    // validateUnsubscribeToken guarantees a string.
    email = verifyUnsubscribeToken(req.query.token as string);
  } catch {
    throw badRequest("Liên kết hủy đăng ký không hợp lệ");
  }

  const subscriber = await Subscriber.findOne({ email });
  if (!subscriber) throw notFound("email đăng ký");
  if (!subscriber.isActive) throw badRequest("Email này đã được hủy đăng ký trước đó");

  subscriber.isActive = false;
  await subscriber.save();
  res.json({ msg: "Hủy đăng ký thành công" });
};

/** Emails every active subscriber about a new book. Never rejects: callers fire and forget. */
export async function notifySubscribers(bookTitle: string): Promise<void> {
  try {
    const subscribers = await Subscriber.find({ isActive: true }).select("email").lean();
    sendEmails(subscribers.map((s) => buildNewBookEmail(s.email, bookTitle)));
  } catch (err) {
    console.error("Không gửi được thông báo sách mới:", err);
  }
}
