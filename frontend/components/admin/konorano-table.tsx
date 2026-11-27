"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { ContentFilters } from "@/components/admin/content-filters";
import type { FuzzyKey } from "@/lib/fuzzy-search";
import { formatDateVi } from "@/lib/format";
import { readerUrl } from "@/lib/site";
import type { Konorano } from "@/lib/types";
import { CoverCell, META_CELL, NAME_CELL, RowActions } from "./row-actions";
import { useAdminList } from "./use-admin-list";
import { useDeleteConfirm } from "./use-delete-confirm";

const SEARCH_KEYS: ReadonlyArray<FuzzyKey<Konorano>> = [
  { name: "name", weight: 3 },
  { name: "author", weight: 1 },
];
const releaseDate = (k: Konorano) => k.releaseDate;

interface KonoranoTableProps {
  konoranos: Konorano[];
  onEdit: (konorano: Konorano) => void;
  onDeleteSuccess: () => void;
}

export function KonoranoTable({ konoranos, onEdit, onDeleteSuccess }: KonoranoTableProps) {
  const { setQuery, setOrder, resetPage, page, totalPages, pageItems, attachTop, goToPage } = useAdminList(konoranos, SEARCH_KEYS, releaseDate);
  const { requestDelete, dialog } = useDeleteConfirm<Konorano>({ endpoint: "/konoranos", noun: "sách", onDeleted: onDeleteSuccess });

  return (
    <div ref={attachTop} className="space-y-4">
      {/* Nothing to filter through yet, so the toolbar would just be noise. */}
      {konoranos.length > 0 && (
        <ContentFilters contentType="konorano" onSearch={setQuery} onSort={setOrder} onFilterChange={resetPage} />
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[80px]">Bìa</TableHead>
            <TableHead>Tên sách</TableHead>
            <TableHead>Tác giả</TableHead>
            <TableHead className="text-center">Ngày phát hành</TableHead>
            <TableHead className="w-[350px] max-w-[350px]">Link bản dịch</TableHead>
            <TableHead className="text-end">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pageItems.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                {konoranos.length === 0 ? "Chưa có sách nào trong thư viện" : "Không có dữ liệu"}
              </TableCell>
            </TableRow>
          ) : (
            pageItems.map((konorano) => (
              <TableRow key={konorano._id}>
                <TableCell>
                  <CoverCell coverImage={konorano.coverImage} name={konorano.name} />
                </TableCell>
                <TableCell lang="ja" className={NAME_CELL}>
                  {konorano.name}
                </TableCell>
                <TableCell lang="ja" className={META_CELL}>
                  {konorano.author}
                </TableCell>
                <TableCell className="text-center font-label text-xs tabular-nums text-muted-foreground">{formatDateVi(konorano.releaseDate)}</TableCell>
                <TableCell className="max-w-[350px]">
                  <a
                    href={konorano.viURL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block truncate text-muted-foreground underline decoration-shu/50 underline-offset-4 hover:text-foreground"
                    title={konorano.viURL}
                  >
                    {konorano.viURL}
                  </a>
                </TableCell>
                <TableCell className="text-end">
                  <RowActions readHref={readerUrl(konorano.filePath)} onEdit={() => onEdit(konorano)} onDelete={() => requestDelete(konorano)} />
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
