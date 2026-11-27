import config from "../config/config.js";

export type CacheTag = "ebooks" | "konoranos" | "hakos";

/**
 * Asks the frontend to rebuild its ISR pages now instead of after the 6h cycle. Fire-and-forget:
 * the change already succeeded, so a failure is only logged. Skipped when REVALIDATE_SECRET is unset.
 */
export function revalidateFrontend(tag: CacheTag): void {
  if (!config.revalidateSecret) return;
  void fetch(`${config.frontendUrl}/api/revalidate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-revalidate-secret": config.revalidateSecret },
    body: JSON.stringify({ tags: [tag] }),
    signal: AbortSignal.timeout(10000),
  })
    .then((res) => {
      if (!res.ok) console.error(`Revalidate "${tag}" thất bại: ${res.status}`);
    })
    .catch((err: unknown) => console.error(`Revalidate "${tag}" lỗi:`, err instanceof Error ? err.message : err));
}
