import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  COMMENTS_QUEUE,
  JOB_PROCESS_COMMENT,
  CommentCreatedEvent,
} from './comments.events';

@Processor(COMMENTS_QUEUE)
export class CommentsProcessor extends WorkerHost {
  private readonly logger = new Logger(CommentsProcessor.name);

  async process(job: Job<CommentCreatedEvent>): Promise<void> {
    switch (job.name) {
      case JOB_PROCESS_COMMENT:
        this.logger.log(
          `Post-processing comment #${job.data.commentId} (parent: ${job.data.parentId ?? 'none'}).`,
        );
        // Add real async work here (notifications, indexing...).
        await Promise.resolve();
        break;
      default:
        this.logger.warn(`Unknown job "${job.name}" skipped.`);
    }
  }
}
