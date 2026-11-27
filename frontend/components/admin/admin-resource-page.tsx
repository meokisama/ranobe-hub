"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, PlusCircle } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { apiErrorMessage } from "@/lib/api";
import { FormBusyContext } from "./use-resource-submit";

interface AdminResourcePageProps<T> {
  title: string;
  description: string;
  /** Label for the "add new" button, e.g. "Thêm Ebook". */
  addLabel: string;
  /**
   * Fetches the full list. Must be defined at module scope (a new function each
   * render would re-trigger the load).
   */
  load: () => Promise<T[]>;
  renderTable: (items: T[], onEdit: (item: T) => void, onDeleteSuccess: () => void) => React.ReactNode;
  renderForm: (item: T | null, onSuccess: () => void, onCancel: () => void) => React.ReactNode;
}

/**
 * Shared shell for the admin list pages: load + reload, header, loading state and
 * the create/edit dialog. Auth is handled by `proxy.ts` server-side and the 401
 * interceptor in `lib/api.ts`, so there's nothing to check here.
 */
export function AdminResourcePage<T>({ title, description, addLabel, load, renderTable, renderForm }: AdminResourcePageProps<T>) {
  const [items, setItems] = useState<T[]>([]);
  const [selected, setSelected] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  /** Bumping the key re-runs the load effect: one fetch path, no duplicate logic. */
  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((list) => {
        if (cancelled) return;
        setItems(list);
        setFailed(false);
      })
      .catch((error) => {
        if (cancelled) return;
        setFailed(true);
        toast.error("Không tải được dữ liệu", { description: apiErrorMessage(error, "Vui lòng thử lại sau.") });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load, reloadKey]);

  const closeForm = useCallback(() => {
    setShowForm(false);
    setSelected(null);
  }, []);

  const openForm = useCallback((item: T | null) => {
    setSelected(item);
    setShowForm(true);
  }, []);

  const handleSuccess = useCallback(() => {
    closeForm();
    refresh();
  }, [closeForm, refresh]);

  return (
    <div className="mx-auto max-w-[96rem] space-y-6 px-4 py-6 md:px-8 md:py-8 lg:px-12 lg:py-10">
      <AdminPageHeader
        title={title}
        description={description}
        count={loading ? undefined : items.length}
        action={
          <Button onClick={() => openForm(null)} className="cursor-pointer">
            <PlusCircle className="h-4 w-4" />
            {addLabel}
          </Button>
        }
      />

      {failed && items.length === 0 ? (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
          Không tải được danh sách.
          <Button
            variant="outline"
            onClick={() => {
              setFailed(false);
              setLoading(true);
              refresh();
            }}
          >
            Thử lại
          </Button>
        </div>
      ) : loading && items.length === 0 ? (
        <div className="flex min-h-[50vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm">Đang tải dữ liệu...</span>
          </div>
        </div>
      ) : (
        renderTable(items, openForm, refresh)
      )}

      {/* Closing mid-upload would unmount the form and hide the request's outcome. */}
      <Dialog open={showForm} onOpenChange={(open) => !open && !formBusy && closeForm()}>
        <DialogContent>
          <FormBusyContext.Provider value={setFormBusy}>{showForm && renderForm(selected, handleSuccess, closeForm)}</FormBusyContext.Provider>
        </DialogContent>
      </Dialog>
    </div>
  );
}
