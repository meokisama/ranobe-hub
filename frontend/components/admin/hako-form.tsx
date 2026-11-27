"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { toDateInputValue } from "@/lib/format";
import type { Hako } from "@/lib/types";
import { FormActions, TextField } from "./book-form-parts";
import { useResourceSubmit } from "./use-resource-submit";

interface HakoFormProps {
  hako: Hako | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const optionalUrl = z
  .string()
  .optional()
  .refine((v) => !v || v.trim() === "" || /^https?:\/\/.+/i.test(v.trim()), { message: "URL không hợp lệ" });

const formSchema = z.object({
  name: z.string().min(1, { message: "Tên sách không được để trống" }),
  hakoId: z.string().optional(),
  uploader: z.string().optional(),
  translator: z.string().optional(),
  lastUpdated: z.string().optional(),
  epub: optionalUrl,
  pdf: optionalUrl,
});

type FormValues = z.infer<typeof formSchema>;

export function HakoForm({ hako, onSuccess, onCancel }: HakoFormProps) {
  const { isSubmitting, submit } = useResourceSubmit("/hakos", "hako");

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: hako?.name ?? "",
      hakoId: hako?.hakoId ?? "",
      uploader: hako?.uploader ?? "",
      translator: hako?.translator ?? "",
      lastUpdated: toDateInputValue(hako?.lastUpdated),
      epub: hako?.epub ?? "",
      pdf: hako?.pdf ?? "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    const lastUpdated = values.lastUpdated?.trim();
    const payload = {
      name: values.name.trim(),
      hakoId: values.hakoId?.trim() ?? "",
      uploader: values.uploader?.trim() ?? "",
      translator: values.translator?.trim() ?? "",
      epub: values.epub?.trim() || null,
      pdf: values.pdf?.trim() || null,
      lastUpdated: lastUpdated ? new Date(lastUpdated).toISOString() : null,
    };
    if (await submit(hako?._id, payload, payload.name)) onSuccess();
  };

  const field = { control: form.control, disabled: isSubmitting };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{hako ? "Chỉnh sửa" : "Thêm mới"} Hako</DialogTitle>
      </DialogHeader>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <TextField {...field} name="name" label="Tên sách" placeholder="Nhập tên sách" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField {...field} name="hakoId" label="Hako ID" placeholder="vd: 12345" />
            <TextField {...field} name="lastUpdated" label="Cập nhật lần cuối" type="date" />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField {...field} name="uploader" label="Uploader" placeholder="Tên người đăng" />
            <TextField {...field} name="translator" label="Translator" placeholder="Tên nhóm dịch" />
          </div>
          <TextField {...field} name="epub" label="URL EPUB" type="url" placeholder="https://..." />
          <TextField {...field} name="pdf" label="URL PDF" type="url" placeholder="https://..." />

          <FormActions isSubmitting={isSubmitting} isEditing={Boolean(hako)} onCancel={onCancel} />
        </form>
      </Form>
    </>
  );
}
