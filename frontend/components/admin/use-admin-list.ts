"use client";

import { useMemo, useState } from "react";
import { useFuzzySearch, type FuzzyKey } from "@/lib/fuzzy-search";
import { sortByDate, type SortOrder } from "@/lib/sort";
import { scrollToRef } from "@/lib/utils";

const PAGE_SIZE = 15;

/** Search, date sort and paging for an admin table. `keys` and `dateOf` must be stable (module scope). */
export function useAdminList<T>(items: T[], keys: ReadonlyArray<FuzzyKey<T>>, dateOf: (item: T) => string | null) {
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<SortOrder>("desc");
  const [requestedPage, setRequestedPage] = useState(1);
  const [top, setTop] = useState<HTMLElement | null>(null);

  const searched = useFuzzySearch(items, query, keys);
  // A query already ranks by relevance; only sort by date when browsing.
  const sorted = useMemo(() => (query.trim() ? searched : sortByDate(searched, order, dateOf)), [searched, query, order, dateOf]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  // Deleting the last row of the last page must not strand the table on an empty page.
  const page = Math.min(requestedPage, totalPages);
  const pageItems = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return {
    setQuery,
    setOrder,
    resetPage: () => setRequestedPage(1),
    page,
    totalPages,
    pageItems,
    /** Callback ref for the element paging scrolls back to. */
    attachTop: setTop,
    goToPage: (next: number) => {
      setRequestedPage(next);
      scrollToRef({ current: top });
    },
  };
}
