"use client";

import { useMemo, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { ContentFilters } from "@/components/admin/content-filters";
import type { FuzzyKey } from "@/lib/fuzzy-search";
import { formatDateVi } from "@/lib/format";
import { readerUrl } from "@/lib/site";
import type { Ebook } from "@/lib/types";
import { CoverCell, META_CELL, NAME_CELL, RowActions } from "./row-actions";
import { useAdminList } from "./use-admin-list";
import { useDeleteConfirm } from "./use-delete-confirm";

const SEARCH_KEYS: ReadonlyArray<FuzzyKey<Ebook>> = [
  { name: "name", weight: 3 },
  { name: "author", weight: 1 },
  { name: "illustrator", weight: 1 },
];
const releaseDate = (e: Ebook) => e.releaseDate;

interface EbookTableProps {
  ebooks: Ebook[];
  onEdit: (ebook: Ebook) => void;
  onDeleteSuccess: () => void;
}

export function EbookTable({ ebooks, onEdit, onDeleteSuccess }: EbookTableProps) {
  const [publisher, setPublisher] = useState("");
  const byPublisher = useMemo(() => (publisher ? ebooks.filter((e) => e.publisher._id === publisher) : ebooks), [ebooks, publisher]);
  const { setQuery, setOrder, resetPage, page, totalPages, pageItems, attachTop, goToPage } = useAdminList(byPublisher, SEARCH_KEYS, releaseDate);
  const { requestDelete, dialog } = useDeleteConfirm<Ebook>({ endpoint: "/ebooks", noun: "ebook", onDeleted: onDeleteSuccess });

  return (
    <>
      {/* Nothing to filter through yet, so the toolbar would just be noise. */}
      {ebooks.length > 0 && (
        <div ref={attachTop}>
          <ContentFilters
            contentType="ebook"
            onSearch={setQuery}
            onSort={setOrder}
            onPublisherFilter={setPublisher}
            onFilterChange={resetPage}
          />
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[80px]">Bìa</TableHead>
            <TableHead>Tên sách</TableHead>
            <TableHead>Tác giả</TableHead>
            <TableHead>Họa sĩ</TableHead>
            <TableHead className="text-center">Ngày phát hành</TableHead>
            <TableHead>Nhãn hiệu</TableHead>
            <TableHead className="text-end">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pageItems.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                {ebooks.length === 0 ? "Chưa có ebook nào trong thư viện" : "Không có dữ liệu"}
              </TableCell>
            </TableRow>
          ) : (
            pageItems.map((ebook) => (
              <TableRow key={ebook._id}>
                <TableCell>
                  <CoverCell coverImage={ebook.coverImage} name={ebook.name} />
                </TableCell>
                <TableCell lang="ja" className={NAME_CELL}>
                  {ebook.name}
                </TableCell>
                <TableCell lang="ja" className={META_CELL}>
                  {ebook.author}
                </TableCell>
                <TableCell lang="ja" className={META_CELL}>
                  {ebook.illustrator}
                </TableCell>
                <TableCell className="text-center font-label text-xs tabular-nums text-muted-foreground">{formatDateVi(ebook.releaseDate)}</TableCell>
                <TableCell className="text-sm font-light text-muted-foreground">{ebook.publisher.name}</TableCell>
                <TableCell className="text-end">
                  <RowActions readHref={readerUrl(ebook.filePath)} onEdit={() => onEdit(ebook)} onDelete={() => requestDelete(ebook)} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {totalPages > 1 && (
        <div className="mt-8">
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={goToPage} />
        </div>
      )}

      {dialog}
    </>
  );
}
