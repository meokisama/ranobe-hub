"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { sortByDate } from "@/lib/sort";
import type { Ebook } from "@/lib/types";
import { BookDetail } from "./book-detail";
import { Hero } from "./hero";
import { Library } from "./library";
import { Splash, useSplashSkipped } from "./splash";

const RING_SIZE = 10;

interface Selection {
  /** The order prev/next walks through: the ring, or the library's current results. */
  list: Ebook[];
  index: number;
}

/** Hero and library share one detail view, so they live under one client boundary. */
export function HomeShelf({ ebooks }: { ebooks: Ebook[] }) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [heroReady, setHeroReady] = useState(false);
  const [lifted, setLifted] = useState(false);
  const splashSkipped = useSplashSkipped();
  const markReady = useCallback(() => setHeroReady(true), []);
  const lift = useCallback(() => setLifted(true), []);

  const newest = useMemo(
    () =>
      sortByDate(ebooks, "desc", (b) => b.createdAt).slice(0, RING_SIZE),
    [ebooks],
  );

  const openFromRing = useCallback((index: number) => setSelection({ list: newest, index }), [newest]);
  const openFromLibrary = useCallback((list: Ebook[], id: string) => {
    const index = list.findIndex((b) => b._id === id);
    if (index >= 0) setSelection({ list, index });
  }, []);
  const close = useCallback(() => setSelection(null), []);
  const step = useCallback((direction: 1 | -1) => {
    setSelection((current) => {
      if (!current) return current;
      const size = current.list.length;
      return { list: current.list, index: (current.index + direction + size) % size };
    });
  }, []);

  const book = selection?.list[selection.index];

  return (
    <>
      {/* With no books there is no ring to wait for. */}
      <Splash ready={heroReady || newest.length === 0} onLift={lift} />
      <Hero books={newest} total={ebooks.length} onOpen={openFromRing} play={splashSkipped || lifted} onReady={markReady} />
      <Library ebooks={ebooks} onOpen={openFromLibrary} />
      <AnimatePresence>
        {selection && book && <BookDetail key="detail" book={book} position={selection.index + 1} total={selection.list.length} onClose={close} onStep={step} />}
      </AnimatePresence>
    </>
  );
}
