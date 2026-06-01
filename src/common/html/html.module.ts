import { Global, Module } from '@nestjs/common';
import { HtmlService } from './html.service';

@Global()
@Module({
  providers: [HtmlService],
  exports: [HtmlService],
})
export class HtmlModule {}
