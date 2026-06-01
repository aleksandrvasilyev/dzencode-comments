import type { PaginatedComments, SortBy, SortOrder } from "../lib/api";
import type { LightboxSource } from "./Lightbox";
import { CommentItem } from "./CommentItem";

interface CommentListProps {
  page: PaginatedComments | null;
  loading: boolean;
  error: string | null;
  sortBy: SortBy;
  order: SortOrder;
  onSort: (field: SortBy) => void;
  onPageChange: (page: number) => void;
  onReplyPosted: () => void;
  onOpenLightbox: (src: LightboxSource) => void;
}

const COLUMNS: { field: SortBy; label: string }[] = [
  { field: "userName", label: "User Name" },
  { field: "email", label: "E-mail" },
  { field: "createdAt", label: "Date added" },
];

export function CommentList({
  page,
  loading,
  error,
  sortBy,
  order,
  onSort,
  onPageChange,
  onReplyPosted,
  onOpenLightbox,
}: CommentListProps) {
  const meta = page?.meta;

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-100 px-4 py-2">
        <span className="text-sm font-medium text-slate-500">Sort by:</span>
        <div className="flex flex-wrap gap-2">
          {COLUMNS.map((col) => {
            const active = sortBy === col.field;
            return (
              <button
                key={col.field}
                onClick={() => onSort(col.field)}
                className={`rounded-md px-3 py-1 text-sm font-medium transition ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "bg-white text-slate-600 hover:bg-slate-200"
                }`}
              >
                {col.label}
                {active && <span className="ml-1">{order === "asc" ? "▲" : "▼"}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && !page && (
        <p className="py-8 text-center text-sm text-slate-400">Loading…</p>
      )}

      {page && page.data.length === 0 && (
        <p className="py-8 text-center text-sm text-slate-400">
          No comments yet. Be the first!
        </p>
      )}

      <div className={`space-y-4 ${loading ? "opacity-60" : ""}`}>
        {page?.data.map((comment) => (
          <CommentItem
            key={comment.id}
            comment={comment}
            depth={0}
            onReplyPosted={onReplyPosted}
            onOpenLightbox={onOpenLightbox}
          />
        ))}
      </div>

      {meta && meta.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <PageBtn
            disabled={meta.page <= 1}
            onClick={() => onPageChange(meta.page - 1)}
          >
            ‹ Prev
          </PageBtn>
          {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((n) => (
            <PageBtn key={n} active={n === meta.page} onClick={() => onPageChange(n)}>
              {n}
            </PageBtn>
          ))}
          <PageBtn
            disabled={meta.page >= meta.totalPages}
            onClick={() => onPageChange(meta.page + 1)}
          >
            Next ›
          </PageBtn>
        </div>
      )}
    </section>
  );
}

function PageBtn({
  children,
  onClick,
  active,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`min-w-[36px] rounded-md border px-3 py-1 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? "border-indigo-600 bg-indigo-600 text-white"
          : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}
