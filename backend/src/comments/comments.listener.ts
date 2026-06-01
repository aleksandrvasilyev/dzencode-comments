import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { CommentsGateway } from './comments.gateway';

import {
  COMMENT_CREATED,
  COMMENTS_QUEUE,
  JOB_PROCESS_COMMENT,
} from './comments.events';
import type { CommentCreatedEvent } from './comments.events';

@Injectable()
export class CommentsListener {
  private readonly logger = new Logger(CommentsListener.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: CommentsGateway,
    @InjectQueue(COMMENTS_QUEUE) private readonly queue: Queue,
  ) {}

  @OnEvent(COMMENT_CREATED)
  async onCommentCreated(event: CommentCreatedEvent): Promise<void> {
    const comment = await this.prisma.comment.findUnique({
      where: { id: event.commentId },
      include: {
        user: {
          select: { id: true, userName: true, email: true, homePage: true },
        },
        attachments: true,
      },
    });

    if (comment) {
      this.gateway.emitCommentCreated(comment);
    }

    await this.queue.add(JOB_PROCESS_COMMENT, event, {
      removeOnComplete: true,
      removeOnFail: 50,
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
    });
  }
}
