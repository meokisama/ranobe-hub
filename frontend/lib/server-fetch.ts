import { API_BASE, MAX_PAGE_SIZE } from "./site";

const REVALIDATE_SECONDS = 6 * 60 * 60;

/**
 * Every item of a paginated list endpoint, ISR-cached and tagged so `/api/revalidate` can bust it.
 * `key` is the property wrapping the array (`{ ebooks: [...] }`).
 *
 * Throws on failure: ISR then keeps serving the last good page instead of caching an empty shelf.
 */
export async function fetchList<T>(path: string, tag: string, key: string): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; ; page++) {
    const res = await fetch(`${API_BASE}/api${path}?page=${page}&limit=${MAX_PAGE_SIZE}`, { next: { revalidate: REVALIDATE_SECONDS, tags: [tag] } });
    if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
    const data = await res.json();
    all.push(...((data?.[key] as T[] | undefined) ?? []));
    if (page >= (data?.pagination?.totalPages ?? 1)) return all;
  }
}
