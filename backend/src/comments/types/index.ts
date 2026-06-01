import { Prisma } from 'generated/prisma/client';
import { CommentSortBy, SortOrder } from '../dto/query-comments.dto';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const PAGE_SIZE = 25;
export const LIST_VERSION_KEY = 'comments:list:version';

export const commentInclude = {
  user: { select: { id: true, userName: true, email: true, homePage: true } },
  attachments: true,
} satisfies Prisma.CommentInclude;

export type CommentWithRelations = Prisma.CommentGetPayload<{
  include: typeof commentInclude;
}>;

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}

export interface CommentNode {
  id: number;
  text: string;
  user: CommentWithRelations['user'];
  attachments: CommentWithRelations['attachments'];
  parentId: number | null;
  createdAt: Date;
  replies: CommentNode[];
}

export interface PaginatedComments {
  data: CommentNode[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    sortBy: CommentSortBy;
    order: SortOrder;
  };
}
