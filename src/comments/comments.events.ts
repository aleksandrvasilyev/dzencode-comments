export const COMMENT_CREATED = 'comment.created';

export interface CommentCreatedEvent {
  commentId: number;
  parentId: number | null;
}

export const COMMENTS_QUEUE = 'comments';
export const JOB_PROCESS_COMMENT = 'process-comment';

