"use client";

import { createContext, useContext, useState } from "react";
import { toast } from "sonner";
import { api, apiErrorMessage } from "@/lib/api";
import { uploadBook } from "@/lib/book-upload";

/** Set by the dialog that hosts a form, so it can refuse to close mid-save. */
export const FormBusyContext = createContext<(busy: boolean) => void>(() => {});

/** POST (new) or PUT (`id` given) to `endpoint`, with toasts. A `book` is uploaded first; `progress` is its percent. Resolves true on success. */
export function useResourceSubmit(endpoint: string, noun: string) {
  const setBusy = useContext(FormBusyContext);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);

  const submit = async (id: string | undefined, data: FormData | object, name: string, book?: File | null): Promise<boolean> => {
    setIsSubmitting(true);
    setBusy(true);
    try {
      if (book && data instanceof FormData) {
        setProgress(0);
        data.append("bookUploadId", await uploadBook(book, setProgress));
        data.append("bookFileName", book.name);
        setProgress(null);
      }
      if (id) await api.put(`${endpoint}/${id}`, data);
      else await api.post(endpoint, data);
      toast.success(id ? "Đã cập nhật" : "Đã thêm", { description: id ? `Đã cập nhật "${name}".` : `Đã thêm "${name}".` });
      return true;
    } catch (error) {
      toast.error("Không lưu được", { description: apiErrorMessage(error, `Không thể lưu ${noun}. Vui lòng thử lại sau.`) });
      return false;
    } finally {
      setIsSubmitting(false);
      setProgress(null);
      setBusy(false);
    }
  };

  return { isSubmitting, progress, submit };
}
