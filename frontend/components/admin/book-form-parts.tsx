import Image from "next/image";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

interface TextFieldProps<V extends FieldValues> {
  control: Control<V>;
  name: FieldPath<V>;
  label: string;
  disabled: boolean;
  type?: "text" | "date" | "url";
  placeholder?: string;
  hint?: string;
  /** Japanese text renders in mincho. */
  ja?: boolean;
}

export function TextField<V extends FieldValues>({ control, name, label, disabled, type = "text", placeholder, hint, ja }: TextFieldProps<V>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input {...field} type={type} placeholder={placeholder} disabled={disabled} lang={ja ? "ja" : undefined} className={ja ? "font-mincho" : undefined} />
          </FormControl>
          {hint && <FormDescription>{hint}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

interface FileFieldProps {
  id: string;
  label: string;
  accept: string;
  hint: string;
  disabled: boolean;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export function FileField({ id, label, accept, hint, disabled, onChange }: FileFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <Input id={id} type="file" accept={accept} onChange={onChange} disabled={disabled} />
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function CoverPreview({ src }: { src: string | null }) {
  return (
    <div className="relative mx-auto aspect-112/159 w-full max-w-56 overflow-hidden rounded-md border p-2 md:h-full md:max-w-none">
      {src ? (
        <Image src={src} alt="Ảnh bìa" fill sizes="(max-width: 768px) 224px, 50vw" className="object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-muted text-sm text-muted-foreground">Chưa có ảnh bìa</div>
      )}
    </div>
  );
}

export function NotifyCheckbox({ checked, onChange, disabled }: { checked: boolean; onChange: (checked: boolean) => void; disabled: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} disabled={disabled} className="size-4 accent-primary" />
      Gửi email thông báo cho người đăng ký
    </label>
  );
}

interface FormActionsProps {
  isSubmitting: boolean;
  isEditing: boolean;
  onCancel: () => void;
  /** Percent of the book file sent so far, while it is uploading. */
  progress?: number | null;
}

export function FormActions({ isSubmitting, isEditing, onCancel, progress }: FormActionsProps) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
        Hủy
      </Button>
      <Button type="submit" disabled={isSubmitting}>
        {typeof progress === "number" ? `Đang tải lên ${progress}%` : isSubmitting ? "Đang lưu..." : isEditing ? "Cập nhật" : "Thêm mới"}
      </Button>
    </DialogFooter>
  );
}
