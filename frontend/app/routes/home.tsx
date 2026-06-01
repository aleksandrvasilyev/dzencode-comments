import { useCallback, useEffect, useState } from "react";
import {
  fetchComments,
  type PaginatedComments,
  type SortBy,
  type SortOrder,
} from "../lib/api";
import { getCommentsSocket } from "../lib/socket";
import { CommentForm } from "../components/CommentForm";
import { CommentList } from "../components/CommentList";
import { Lightbox, type LightboxSource } from "../components/Lightbox";

export function meta() {
  return [
    { title: "Comments" },
    { name: "description", content: "SPA comments board" },
  ];
}

export default function Home() {
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortBy>("createdAt");
  const [order, setOrder] = useState<SortOrder>("desc"); // LIFO by default

  const [data, setData] = useState<PaginatedComments | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<LightboxSource | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchComments({ page, sortBy, order })
      .then(setData)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load comments.")
      )
      .finally(() => setLoading(false));
  }, [page, sortBy, order]);

  useEffect(load, [load]);

  // Realtime: refresh when anyone posts a new comment.
  useEffect(() => {
    const socket = getCommentsSocket();
    const onCreated = () => load();
    socket.on("comment:created", onCreated);
    return () => {
      socket.off("comment:created", onCreated);
    };
  }, [load]);

  const handleSort = (field: SortBy) => {
    if (field === sortBy) {
      setOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setOrder("desc");
    }
    setPage(1);
  };

  const handleNewRootComment = () => {
    // New top-level comment -> jump to first page (LIFO shows it on top).
    if (page !== 1) setPage(1);
    else load();
  };

  return (
    <main className="min-h-screen bg-slate-50 py-8">
      <div className="mx-auto w-full max-w-3xl px-4">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Comments</h1>
          <p className="text-sm text-slate-500">
            Leave a comment, reply to others, attach images or text files.
          </p>
        </header>

        <div className="mb-8">
          <CommentForm onSuccess={handleNewRootComment} />
        </div>

        <CommentList
          page={data}
          loading={loading}
          error={error}
          sortBy={sortBy}
          order={order}
          onSort={handleSort}
          onPageChange={setPage}
          onReplyPosted={load}
          onOpenLightbox={setLightbox}
        />
      </div>

      <Lightbox source={lightbox} onClose={() => setLightbox(null)} />
    </main>
  );
}
