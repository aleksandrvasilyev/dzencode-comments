import { useState } from "react";
import { attachmentUrl, type Attachment, type CommentNode } from "../lib/api";
import type { LightboxSource } from "./Lightbox";
import { CommentForm } from "./CommentForm";

interface CommentItemProps {
  comment: CommentNode;
  depth: number;
  onReplyPosted: () => void;
  onOpenLightbox: (src: LightboxSource) => void;
}

const AVATAR_COLORS = [
  "from-indigo-400 to-purple-400",
  "from-sky-400 to-blue-500",
  "from-emerald-400 to-teal-500",
  "from-amber-400 to-orange-500",
  "from-pink-400 to-rose-500",
];

function avatarColor(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${String(
    d.getFullYear()
  ).slice(2)} в ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function CommentItem({
  comment,
  depth,
  onReplyPosted,
  onOpenLightbox,
}: CommentItemProps) {
  const [replying, setReplying] = useState(false);
  const { user } = comment;

  return (
    <div className={depth > 0 ? "mt-3 border-l-2 border-slate-100 pl-4" : ""}>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold text-white ${avatarColor(
              user.userName
            )}`}
          >
            {user.userName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2">
              <span className="font-semibold text-slate-800">
                {user.homePage ? (
                  <a
                    href={user.homePage}
                    target="_blank"
                    rel="noreferrer noopener nofollow"
                    className="hover:underline"
                  >
                    {user.userName}
                  </a>
                ) : (
                  user.userName
                )}
              </span>
              <span className="text-xs text-slate-400">{user.email}</span>
            </div>
            <span className="text-xs text-slate-400">
              {formatDate(comment.createdAt)}
            </span>
          </div>
        </div>

        <div
          className="comment-body mt-3 text-sm leading-relaxed text-slate-700"
          dangerouslySetInnerHTML={{ __html: comment.text }}
        />

        {comment.attachments.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-3">
            {comment.attachments.map((a) => (
              <AttachmentView
                key={a.id}
                attachment={a}
                onOpen={onOpenLightbox}
              />
            ))}
          </div>
        )}

        <button
          onClick={() => setReplying((v) => !v)}
          className="mt-3 text-xs font-medium text-indigo-600 hover:underline"
        >
          {replying ? "Cancel" : "Reply"}
        </button>
      </div>

      {replying && (
        <div className="mt-3">
          <CommentForm
            parentId={comment.id}
            onCancel={() => setReplying(false)}
            onSuccess={() => {
              setReplying(false);
              onReplyPosted();
            }}
          />
        </div>
      )}

      {comment.replies.length > 0 && (
        <div className="mt-1">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              onReplyPosted={onReplyPosted}
              onOpenLightbox={onOpenLightbox}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function AttachmentView({
  attachment,
  onOpen,
}: {
  attachment: Attachment;
  onOpen: (src: LightboxSource) => void;
}) {
  const url = attachmentUrl(attachment);

  if (attachment.type === "IMAGE") {
    return (
      <button
        type="button"
        onClick={() =>
          onOpen({ kind: "image", url, title: attachment.originalName })
        }
        className="group overflow-hidden rounded-lg border border-slate-200 transition hover:shadow-md"
      >
        <img
          src={url}
          alt={attachment.originalName}
          className="h-auto max-h-40 w-auto transition group-hover:scale-[1.03]"
        />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() =>
        onOpen({ kind: "text", url, title: attachment.originalName })
      }
      className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50"
    >
      <span aria-hidden>📄</span>
      <span className="max-w-[160px] truncate">{attachment.originalName}</span>
    </button>
  );
}
