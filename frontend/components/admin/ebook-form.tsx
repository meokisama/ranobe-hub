"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiErrorMessage } from "@/lib/api";
import { toDateInputValue } from "@/lib/format";
import { loadPublishers } from "@/lib/publishers";
import type { Ebook, Publisher } from "@/lib/types";
import { CoverPreview, FileField, FormActions, NotifyCheckbox, TextField } from "./book-form-parts";
import { PublisherDialog } from "./publisher-dialog";
import { useBookFiles } from "./use-book-files";
import { useResourceSubmit } from "./use-resource-submit";

const formSchema = z.object({
  name: z.string().min(1, { message: "Tên sách không được để trống" }),
  author: z.string().min(1, { message: "Tên tác giả không được để trống" }),
  illustrator: z.string().optional(),
  releaseDate: z.string().min(1, { message: "Ngày phát hành không được để trống" }),
  publisher: z.string().min(1, { message: "Nhãn hiệu không được để trống" }),
});
type FormValues = z.infer<typeof formSchema>;

interface EbookFormProps {
  ebook: Ebook | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export function EbookForm({ ebook, onSuccess, onCancel }: EbookFormProps) {
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [publishersVersion, setPublishersVersion] = useState(0);
  const [notify, setNotify] = useState(true);
  const { isSubmitting, submit } = useResourceSubmit("/ebooks", "ebook");

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: ebook?.name ?? "",
      author: ebook?.author ?? "",
      illustrator: ebook?.illustrator === "Unknown" ? "" : (ebook?.illustrator ?? ""),
      releaseDate: toDateInputValue(ebook?.releaseDate),
      publisher: ebook?.publisher._id ?? "",
    },
  });

  // Only fill empty fields so nothing the admin typed is overwritten.
  const files = useBookFiles(ebook?.coverImage ?? null, (prefill) => {
    let filled = false;
    for (const [field, value] of [
      ["name", prefill.title],
      ["author", prefill.author],
      ["illustrator", prefill.illustrator],
      ["releaseDate", prefill.releaseDate],
    ] as const) {
      if (value && !form.getValues(field)) {
        form.setValue(field, value, { shouldValidate: true });
        filled = true;
      }
    }
    return filled;
  });

  useEffect(() => {
    let cancelled = false;
    loadPublishers()
      .then((list) => !cancelled && setPublishers(list))
      .catch((error) => toast.error("Không tải được nhãn hiệu", { description: apiErrorMessage(error, "Vui lòng thử lại sau.") }));
    return () => {
      cancelled = true;
    };
  }, [publishersVersion]);

  const onSubmit = async (values: FormValues) => {
    if (!ebook && (!files.bookFile || !files.coverFile)) {
      toast.error("Thiếu file", { description: "Cần cả ảnh bìa và file ebook." });
      return;
    }

    const data = new FormData();
    data.append("name", values.name);
    data.append("author", values.author);
    data.append("illustrator", values.illustrator || "Unknown");
    data.append("releaseDate", values.releaseDate);
    data.append("publisher", values.publisher);
    if (files.coverFile) data.append("cover", files.coverFile);
    if (files.bookFile) data.append("ebook", files.bookFile);
    if (!ebook) data.append("notify", String(notify));

    if (await submit(ebook?._id, data, values.name)) onSuccess();
  };

  const busy = isSubmitting || files.isParsing;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{ebook ? "Chỉnh sửa" : "Thêm mới"} Ebook</DialogTitle>
      </DialogHeader>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="flex flex-col gap-6 md:flex-row">
            <div className="w-full md:w-1/2">
              <CoverPreview src={files.coverPreview} />
            </div>

            <div className="min-w-0 flex-1 space-y-4">
              <TextField control={form.control} name="name" label="Tên sách" disabled={isSubmitting} ja />
              <TextField control={form.control} name="author" label="Tác giả" disabled={isSubmitting} ja />
              <TextField control={form.control} name="illustrator" label="Họa sĩ (không bắt buộc)" disabled={isSubmitting} ja />
              <TextField control={form.control} name="releaseDate" label="Ngày phát hành" type="date" disabled={isSubmitting} />

              <FormField
                control={form.control}
                name="publisher"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nhãn hiệu</FormLabel>
                    <div className="flex gap-2">
                      <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                        <FormControl>
                          <SelectTrigger className="min-w-0 flex-1">
                            <SelectValue placeholder="Chọn nhãn hiệu" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {publishers.map((publisher) => (
                            <SelectItem key={publisher._id} value={publisher._id}>
                              {publisher.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <PublisherDialog onClose={() => setPublishersVersion((v) => v + 1)} />
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FileField
                id="cover"
                label={files.coverPreview ? "Thay ảnh bìa" : "Ảnh bìa"}
                accept="image/*"
                hint="JPG, PNG hoặc GIF."
                disabled={isSubmitting}
                onChange={files.onCoverChange}
              />
              <FileField
                id="ebook"
                label={ebook ? "Thay file ebook (không bắt buộc)" : "File ebook"}
                accept=".epub"
                hint={files.isParsing ? "Đang đọc thông tin từ EPUB..." : "EPUB. Tên, tác giả và ảnh bìa sẽ được điền sẵn."}
                disabled={busy}
                onChange={files.onBookChange}
              />
              {ebook && <p className="truncate text-xs font-medium">File hiện tại: {ebook.filePath}</p>}

              {!ebook && <NotifyCheckbox checked={notify} onChange={setNotify} disabled={isSubmitting} />}
            </div>
          </div>

          <FormActions isSubmitting={busy} isEditing={Boolean(ebook)} onCancel={onCancel} />
        </form>
      </Form>
    </>
  );
}
