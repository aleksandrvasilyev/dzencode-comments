import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { CaptchaModule } from 'src/captcha/captcha.module';
import { COMMENTS_QUEUE } from './comments.events';
import { CommentsController } from './comments.controller';
import { CommentsService } from './comments.service';
import { CommentsGateway } from './comments.gateway';
import { CommentsListener } from './comments.listener';
import { CommentsProcessor } from './comments.processor';

@Module({
  imports: [CaptchaModule, BullModule.registerQueue({ name: COMMENTS_QUEUE })],
  controllers: [CommentsController],
  providers: [
    CommentsService,
    CommentsGateway,
    CommentsListener,
    CommentsProcessor,
  ],
})
export class CommentsModule {}
