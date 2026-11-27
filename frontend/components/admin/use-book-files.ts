"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { extractEpubForForm, type EpubFormPrefill } from "@/lib/epub-metadata";
import { coverUrl } from "@/lib/site";

/**
 * Cover and book file pickers for the ebook/konorano forms. Picking an EPUB reads its metadata:
 * `onPrefill` fills the text fields and returns whether it filled any; the EPUB's cover is used
 * only when the book has no cover yet.
 */
export function useBookFiles(existingCover: string | null, onPrefill: (prefill: EpubFormPrefill) => boolean) {
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [bookFile, setBookFile] = useState<File | null>(null);
  const [pickedPreview, setPickedPreview] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  // Read after an await, so it must not come from a stale render.
  const coverRef = useRef<File | null>(null);

  useEffect(() => {
    if (!pickedPreview) return;
    return () => URL.revokeObjectURL(pickedPreview);
  }, [pickedPreview]);

  const pickCover = (file: File) => {
    coverRef.current = file;
    setCoverFile(file);
    setPickedPreview(URL.createObjectURL(file));
  };

  const onCoverChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) pickCover(file);
  };

  const onBookChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBookFile(file);
    if (!file.name.toLowerCase().endsWith(".epub")) return;

    setIsParsing(true);
    try {
      const prefill = await extractEpubForForm(file);
      let filled = onPrefill(prefill);
      if (prefill.coverFile && !existingCover && !coverRef.current) {
        pickCover(prefill.coverFile);
        filled = true;
      }
      if (filled) toast.success("Đã điền thông tin từ EPUB", { description: "Kiểm tra lại và chỉnh sửa nếu cần." });
    } catch (error) {
      // The admin can still fill everything by hand.
      console.error("Không đọc được metadata EPUB:", error);
    } finally {
      setIsParsing(false);
    }
  };

  return {
    coverFile,
    bookFile,
    coverPreview: pickedPreview ?? (existingCover ? coverUrl(existingCover) : null),
    isParsing,
    onCoverChange,
    onBookChange,
  };
}
