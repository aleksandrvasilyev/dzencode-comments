// Thin client for the NestJS Comments API.
// The origin is configurable via VITE_API_URL (defaults to the local backend).

export const API_ORIGIN =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") ?? "http://localhost:3000";

export const API_BASE = `${API_ORIGIN}/api`;

export type SortBy = "createdAt" | "userName" | "email";
export type SortOrder = "asc" | "desc";
export type AttachmentType = "IMAGE" | "TEXT";

export interface CommentUser {
  id: number;
  userName: string;
  email: string;
  homePage: string | null;
}

export interface Attachment {
  id: number;
  type: AttachmentType;
  originalName: string;
  fileName: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
}

export interface CommentNode {
  id: number;
  text: string;
  user: CommentUser;
  attachments: Attachment[];
  parentId: number | null;
  createdAt: string;
  replies: CommentNode[];
}

export interface PaginatedComments {
  data: CommentNode[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    sortBy: SortBy;
    order: SortOrder;
  };
}

export interface Captcha {
  token: string;
  image: string; // raw inline SVG
}

export interface PreviewResult {
  valid: boolean;
  error?: string;
  html: string;
}

export function attachmentUrl(a: Attachment): string {
  return `${API_ORIGIN}/uploads/${a.fileName}`;
}

/** Extracts the human-readable message from a Nest error response. */
async function toError(res: Response): Promise<Error> {
  let message = `Request failed (${res.status})`;
  try {
    const body = (await res.json()) as { message?: string | string[] };
    if (Array.isArray(body.message)) message = body.message.join(" ");
    else if (body.message) message = body.message;
  } catch {
    /* ignore non-JSON bodies */
  }
  return new Error(message);
}

export async function fetchComments(params: {
  page: number;
  sortBy: SortBy;
  order: SortOrder;
}): Promise<PaginatedComments> {
  const query = new URLSearchParams({
    page: String(params.page),
    sortBy: params.sortBy,
    order: params.order,
  });
  const res = await fetch(`${API_BASE}/comments?${query}`);
  if (!res.ok) throw await toError(res);
  return res.json();
}

export async function fetchCaptcha(): Promise<Captcha> {
  const res = await fetch(`${API_BASE}/captcha`);
  if (!res.ok) throw await toError(res);
  return res.json();
}

export async function previewComment(text: string): Promise<PreviewResult> {
  const res = await fetch(`${API_BASE}/comments/preview`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw await toError(res);
  return res.json();
}

export async function createComment(form: FormData): Promise<CommentNode> {
  const res = await fetch(`${API_BASE}/comments`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw await toError(res);
  return res.json();
}
