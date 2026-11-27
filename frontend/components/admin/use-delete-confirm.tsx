"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { api, apiErrorMessage } from "@/lib/api";

interface Deletable {
  _id: string;
  name: string;
}

interface Options<T> {
  /** API collection, e.g. "/ebooks". */
  endpoint: string;
  /** What the item is called in messages, e.g. "ebook", "nhãn hiệu". */
  noun: string;
  onDeleted: (item: T) => void;
}

/** Confirm-then-delete flow for one row: call `requestDelete(item)`, render `dialog`. */
export function useDeleteConfirm<T extends Deletable>({ endpoint, noun, onDeleted }: Options<T>) {
  const [target, setTarget] = useState<T | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const requestDelete = (item: T) => {
    setTarget(item);
    setOpen(true);
  };

  const confirm = async (event: React.MouseEvent) => {
    // AlertDialogAction closes on click; keep it open so the pending state is visible.
    event.preventDefault();
    if (!target) return;
    setDeleting(true);
    try {
      await api.delete(`${endpoint}/${target._id}`);
      toast.success("Đã xóa", { description: `Đã xóa ${noun} "${target.name}".` });
      setOpen(false);
      onDeleted(target);
    } catch (error) {
      toast.error("Không xóa được", { description: apiErrorMessage(error, `Không thể xóa ${noun}. Vui lòng thử lại sau.`) });
    } finally {
      setDeleting(false);
    }
  };

  const dialog = (
    <AlertDialog open={open} onOpenChange={(next) => !deleting && setOpen(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
          <AlertDialogDescription>
            Xóa {noun} &quot;{target?.name}&quot;? Hành động này không thể hoàn tác.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Hủy</AlertDialogCancel>
          <AlertDialogAction onClick={confirm} disabled={deleting} className="bg-destructive text-white hover:bg-destructive/90">
            {deleting ? "Đang xóa..." : "Xóa"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { requestDelete, dialog };
}
