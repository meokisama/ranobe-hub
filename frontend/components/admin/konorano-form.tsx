"use client";

import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { toDateInputValue } from "@/lib/format";
import type { Konorano } from "@/lib/types";
import { CoverPreview, FileField, FormActions, NotifyCheckbox, TextField } from "./book-form-parts";
import { useBookFiles } from "./use-book-files";
import { useResourceSubmit } from "./use-resource-submit";

const DEFAULT_AUTHOR = "宝島社";

const formSchema = z.object({
  name: z.string().min(1, { message: "Tên sách không được để trống" }),
  author: z.string().optional(),
  releaseDate: z.string().min(1, { message: "Ngày phát hành không được để trống" }),
  viURL: z
    .string()
    .min(1, { message: "Link bản dịch tiếng Việt không được để trống" })
    .pipe(z.url({ message: "Link không hợp lệ" })),
});
type FormValues = z.infer<typeof formSchema>;

interface KonoranoFormProps {
  konorano: Konorano | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export function KonoranoForm({ konorano, onSuccess, onCancel }: KonoranoFormProps) {
  const [notify, setNotify] = useState(true);
  const { isSubmitting, submit } = useResourceSubmit("/konoranos", "sách");

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: konorano?.name ?? "",
      author: konorano?.author ?? DEFAULT_AUTHOR,
      releaseDate: toDateInputValue(konorano?.releaseDate),
      viURL: konorano?.viURL ?? "",
    },
  });

  // Only fill empty fields so nothing the admin typed is overwritten.
  const files = useBookFiles(konorano?.coverImage ?? null, (prefill) => {
    let filled = false;
    for (const [field, value] of [
      ["name", prefill.title],
      ["releaseDate", prefill.releaseDate],
    ] as const) {
      if (value && !form.getValues(field)) {
        form.setValue(field, value, { shouldValidate: true });
        filled = true;
      }
    }
    return filled;
  });

  const onSubmit = async (values: FormValues) => {
    if (!konorano && (!files.coverFile || !files.bookFile)) {
      toast.error("Thiếu file", { description: "Cần cả ảnh bìa và file sách." });
      return;
    }

    const data = new FormData();
    data.append("name", values.name);
    data.append("author", values.author || DEFAULT_AUTHOR);
    data.append("releaseDate", values.releaseDate);
    data.append("viURL", values.viURL);
    if (files.coverFile) data.append("cover", files.coverFile);
    if (files.bookFile) data.append("konorano", files.bookFile);
    if (!konorano) data.append("notify", String(notify));

    if (await submit(konorano?._id, data, values.name)) onSuccess();
  };

  const busy = isSubmitting || files.isParsing;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{konorano ? "Chỉnh sửa" : "Thêm mới"} Konorano</DialogTitle>
      </DialogHeader>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="flex flex-col gap-6 md:flex-row">
            <div className="w-full md:w-1/2">
              <CoverPreview src={files.coverPreview} />
            </div>

            <div className="min-w-0 flex-1 space-y-4">
              <TextField control={form.control} name="name" label="Tên sách" placeholder="Nhập tên sách" disabled={isSubmitting} ja />
              <TextField
                control={form.control}
                name="author"
                label="Tác giả"
                placeholder={DEFAULT_AUTHOR}
                hint={`Để trống sẽ dùng "${DEFAULT_AUTHOR}".`}
                disabled={isSubmitting}
                ja
              />
              <TextField control={form.control} name="releaseDate" label="Ngày phát hành" type="date" disabled={isSubmitting} />
              <TextField control={form.control} name="viURL" label="Link bản dịch tiếng Việt" type="url" disabled={isSubmitting} />

              <FileField
                id="cover"
                label={konorano ? "Thay ảnh bìa (không bắt buộc)" : "Ảnh bìa"}
                accept="image/*"
                hint="JPG, PNG hoặc GIF."
                disabled={isSubmitting}
                onChange={files.onCoverChange}
              />
              <FileField
                id="konorano"
                label={konorano ? "Thay file sách (không bắt buộc)" : "File sách"}
                accept=".epub,.pdf"
                hint={files.isParsing ? "Đang đọc thông tin từ EPUB..." : "EPUB hoặc PDF. Với EPUB, tên, ngày và ảnh bìa sẽ được điền sẵn."}
                disabled={busy}
                onChange={files.onBookChange}
              />

              {!konorano && <NotifyCheckbox checked={notify} onChange={setNotify} disabled={isSubmitting} />}
            </div>
          </div>

          <FormActions isSubmitting={busy} isEditing={Boolean(konorano)} onCancel={onCancel} />
        </form>
      </Form>
    </>
  );
}
