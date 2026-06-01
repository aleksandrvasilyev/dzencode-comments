import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { CreateCommentDto } from './dto/create-comment.dto';
import {
  commentInclude,
  CommentNode,
  CommentWithRelations,
  LIST_VERSION_KEY,
  PAGE_SIZE,
  RequestMeta,
} from './types';
import { CommentSortBy, QueryCommentsDto } from './dto/query-comments.dto';
import { PaginatedComments } from './types';
import { PreviewCommentResponseDto } from './dto/preview-comment.dto';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { FilesService, ProcessedFile } from 'src/files/files.service';
import { HtmlService } from 'src/common/html/html.service';
import { CaptchaService } from 'src/captcha/captcha.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { COMMENT_CREATED, CommentCreatedEvent } from './comments.events';
import type { Cache } from 'cache-manager';
import { Prisma } from 'generated/prisma/client';

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly captcha: CaptchaService,
    private readonly html: HtmlService,
    private readonly files: FilesService,
    private readonly events: EventEmitter2,
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
  ) {}

  async create(
    dto: CreateCommentDto,
    file: Express.Multer.File | undefined,
    meta: RequestMeta,
  ): Promise<CommentNode> {
    this.captcha.verify({ token: dto.captchaToken, answer: dto.captchaText });
    const validation = this.html.validateXhtml(dto.text);

    if (!validation.valid) {
      throw new BadRequestException(validation.error);
    }

    const safeText = this.html.sanitize(dto.text);
    if (!safeText) {
      throw new BadRequestException(
        'Message text cannot be empty after sanitization.',
      );
    }

    if (dto.parentId) {
      const parent = await this.prisma.comment.findUnique({
        where: { id: dto.parentId },
      });

      if (!parent) {
        throw new BadRequestException('Parent comment does not exist.');
      }
    }

    let processed: ProcessedFile | undefined;
    if (file) {
      processed = await this.files.process(file);
    }

    const comment = await this.prisma.$transaction(async (tx) => {
      const client = tx as unknown as PrismaService;
      const user = await client.user.upsert({
        where: { userName_email: { userName: dto.userName, email: dto.email } },
        update: { homePage: dto.homePage ?? null },
        create: {
          userName: dto.userName,
          email: dto.email,
          homePage: dto.homePage ?? null,
        },
      });

      return client.comment.create({
        data: {
          text: safeText,
          userId: user.id,
          parentId: dto.parentId ?? null,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          attachments: processed
            ? {
                create: {
                  type: processed.type,
                  originalName: processed.originalName,
                  fileName: processed.fileName,
                  mimeType: processed.mimeType,
                  size: processed.size,
                  width: processed.width ?? null,
                  height: processed.height ?? null,
                },
              }
            : undefined,
        },
        include: commentInclude,
      });
    });

    await this.invalidateListCache();

    this.events.emit(COMMENT_CREATED, {
      commentId: comment.id,
      parentId: comment.parentId,
    } satisfies CommentCreatedEvent);

    return this.toNode(comment, []);
  }

  async findTopLevel(query: QueryCommentsDto): Promise<PaginatedComments> {
    const cacheKey = await this.listCacheKey(query);
    const cached = await this.cache.get<PaginatedComments>(cacheKey);

    if (cached) {
      return cached;
    }

    const [total, roots] = await Promise.all([
      this.prisma.comment.count({ where: { parentId: null } }),
      this.prisma.comment.findMany({
        where: { parentId: null },
        orderBy: this.buildOrderBy(query),
        skip: (query.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include: commentInclude,
      }),
    ]);

    const childrenByParent = await this.loadDescendants(roots.map((r) => r.id));
    const data = roots.map((root) =>
      this.toNode(root, this.buildReplies(root.id, childrenByParent)),
    );
    const result: PaginatedComments = {
      data,
      meta: {
        page: query.page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
        sortBy: query.sortBy,
        order: query.order,
      },
    };

    await this.cache.set(cacheKey, result);
    return result;
  }

  preview(text: string): PreviewCommentResponseDto {
    const validation = this.html.validateXhtml(text);
    if (!validation.valid) {
      return { valid: false, error: validation.error, html: '' };
    }

    return { valid: true, html: this.html.sanitize(text) };
  }

  private buildOrderBy(
    query: QueryCommentsDto,
  ): Prisma.CommentOrderByWithRelationInput {
    const order: Prisma.SortOrder = query.order;
    switch (query.sortBy) {
      case CommentSortBy.UserName:
        return { user: { userName: order } };
      case CommentSortBy.Email:
        return { user: { email: order } };
      case CommentSortBy.CreatedAt:
      default:
        return { createdAt: order };
    }
  }

  private async loadDescendants(
    rootIds: number[],
  ): Promise<Map<number, CommentWithRelations[]>> {
    const grouped = new Map<number, CommentWithRelations[]>();

    let frontier = rootIds;

    while (frontier.length > 0) {
      const children = await this.prisma.comment.findMany({
        where: { parentId: { in: frontier } },
        orderBy: { createdAt: 'asc' },
        include: commentInclude,
      });

      if (children.length === 0) break;

      for (const child of children) {
        const parentId = child.parentId as number;
        const bucket = grouped.get(parentId) ?? [];
        bucket.push(child);
        grouped.set(parentId, bucket);
      }
      frontier = children.map((c) => c.id);
    }

    return grouped;
  }

  private buildReplies(
    parentId: number,
    childrenByParent: Map<number, CommentWithRelations[]>,
  ): CommentNode[] {
    const children = childrenByParent.get(parentId) ?? [];
    return children.map((child) =>
      this.toNode(child, this.buildReplies(child.id, childrenByParent)),
    );
  }

  private toNode(
    comment: CommentWithRelations,
    replies: CommentNode[],
  ): CommentNode {
    return {
      id: comment.id,
      text: comment.text,
      user: comment.user,
      attachments: comment.attachments,
      parentId: comment.parentId,
      createdAt: comment.createdAt,
      replies,
    };
  }

  private async listCacheKey(query: QueryCommentsDto): Promise<string> {
    const version = await this.getListVersion();
    return `comments:list:v${version}:p${query.page}:${query.sortBy}:${query.order}`;
  }

  private async getListVersion(): Promise<number> {
    const version = await this.cache.get<number>(LIST_VERSION_KEY);
    if (!version) {
      await this.cache.set(LIST_VERSION_KEY, 1, 0);
      return 1;
    }
    return version;
  }

  private async invalidateListCache(): Promise<void> {
    const version = await this.getListVersion();
    await this.cache.set(LIST_VERSION_KEY, version + 1, 0);
  }
}
