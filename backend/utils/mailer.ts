import Bottleneck from "bottleneck";
import { Resend, type CreateBatchOptions } from "resend";
import config from "../config/config.js";
import type { EmailPayload } from "./emailTemplates.js";

// Resend allows 100 emails per batch and 2 requests per second.
const BATCH_SIZE = 100;
const limiter = new Bottleneck({ minTime: 800, maxConcurrent: 1 });

// `new Resend()` throws without a key, so build it lazily and run without email when unset.
let client: Resend | null | undefined;
function resend(): Resend | null {
  if (client === undefined) {
    client = config.email.resendApiKey ? new Resend(config.email.resendApiKey) : null;
    if (!client) console.warn("RESEND_API_KEY chưa đặt: bỏ qua gửi email.");
  }
  return client;
}

/** Sends in the background; failures are logged, never thrown at the request that triggered them. */
export function sendEmails(emails: EmailPayload[]): void {
  const api = resend();
  if (!api || emails.length === 0) return;
  void (async () => {
    for (let i = 0; i < emails.length; i += BATCH_SIZE) {
      const chunk = emails.slice(i, i + BATCH_SIZE);
      try {
        const { error } = await limiter.schedule(() => api.batch.send(chunk as CreateBatchOptions));
        if (error) console.error(`Resend lỗi ở lô ${i / BATCH_SIZE + 1} (${chunk.length} email):`, error);
      } catch (err) {
        console.error("Resend lỗi:", err);
      }
    }
  })();
}
