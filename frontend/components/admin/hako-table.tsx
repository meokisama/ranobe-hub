"use client";

import { BookOpen, FileText } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { ContentFilters } from "@/components/admin/content-filters";
import type { FuzzyKey } from "@/lib/fuzzy-search";
import { formatDateVi } from "@/lib/format";
import { hakoReaderUrl } from "@/lib/site";
import type { Hako } from "@/lib/types";
import { RowActions } from "./row-actions";
import { useAdminList } from "./use-admin-list";
import { useDeleteConfirm } from "./use-delete-confirm";

const SEARCH_KEYS: ReadonlyArray<FuzzyKey<Hako>> = [
  { name: "name", weight: 3 },
  { name: "uploader", weight: 1 },
  { name: "translator", weight: 1 },
  { name: "hakoId", weight: 2, get: (h) => h.hakoId ?? "" },
];
const lastUpdated = (h: Hako) => h.lastUpdated;

const FILE_PILL =
  "inline-flex items-center gap-1 rounded-full border border-foreground/25 px-2 py-0.5 font-label text-[10px] uppercase tracking-[0.1em] text-foreground transition-colors hover:bg-foreground hover:text-background";
const TEXT_CELL = "w-[160px] max-w-[160px] truncate text-sm text-muted-foreground";

interface HakoTableProps {
  hakos: Hako[];
  onEdit: (hako: Hako) => void;
  onDeleteSuccess: () => void;
}

export function HakoTable({ hakos, onEdit, onDeleteSuccess }: HakoTableProps) {
  const { setQuery, setOrder, resetPage, page, totalPages, pageItems, attachTop, goToPage } = useAdminList(hakos, SEARCH_KEYS, lastUpdated);
  const { requestDelete, dialog } = useDeleteConfirm<Hako>({ endpoint: "/hakos", noun: "hako", onDeleted: onDeleteSuccess });

  return (
    <div ref={attachTop} className="space-y-4">
      {/* Nothing to filter through yet, so the toolbar would just be noise. */}
      {hakos.length > 0 && <ContentFilters contentType="hako" onSearch={setQuery} onSort={setOrder} onFilterChange={resetPage} />}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[80px]">ID</TableHead>
            <TableHead className="min-w-[260px]">Tên sách</TableHead>
            <TableHead className="w-[160px]">Uploader</TableHead>
            <TableHead className="w-[160px]">Translator</TableHead>
            <TableHead className="text-center">Cập nhật</TableHead>
            <TableHead className="text-center">File</TableHead>
            <TableHead className="text-end">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pageItems.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                {hakos.length === 0 ? "Chưa có Hako nào trong kho lưu trữ" : "Không có dữ liệu"}
              </TableCell>
            </TableRow>
          ) : (
            pageItems.map((hako) => (
              <TableRow key={hako._id}>
                <TableCell className="font-label text-[11px] text-muted-foreground tabular-nums">{hako.hakoId ?? "-"}</TableCell>
                <TableCell className="min-w-[260px] max-w-[420px] whitespace-normal break-words text-[15px] font-medium leading-snug transition-colors group-hover:text-shu">
                  {hako.name}
                </TableCell>
                <TableCell className={TEXT_CELL} title={hako.uploader || undefined}>
                  {hako.uploader || "-"}
                </TableCell>
                <TableCell className={TEXT_CELL} title={hako.translator || undefined}>
                  {hako.translator || "-"}
                </TableCell>
                <TableCell className="text-center font-label text-xs tabular-nums text-muted-foreground">{formatDateVi(hako.lastUpdated)}</TableCell>
                <TableCell>
                  <div className="flex items-center justify-center gap-1.5">
                    {hako.epub && (
                      <a href={hako.epub} target="_blank" rel="noopener noreferrer" className={FILE_PILL}>
                        <BookOpen className="h-3 w-3" />
                        EPUB
                      </a>
                    )}
                    {hako.pdf && (
                      <a href={hako.pdf} target="_blank" rel="noopener noreferrer" className={FILE_PILL}>
                        <FileText className="h-3 w-3" />
                        PDF
                      </a>
                    )}
                    {!hako.epub && !hako.pdf && <span className="text-xs text-muted-foreground">-</span>}
                  </div>
                </TableCell>
                <TableCell className="text-end">
                  <RowActions readHref={hakoReaderUrl(hako)} onEdit={() => onEdit(hako)} onDelete={() => requestDelete(hako)} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={goToPage} />}

      {dialog}
    </div>
  );
}
