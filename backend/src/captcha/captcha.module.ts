import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CaptchaService } from './captcha.service';
import { CaptchaController } from './captcha.controller';

@Module({
  imports: [JwtModule.register({})],
  controllers: [CaptchaController],
  providers: [CaptchaService],
  exports: [CaptchaService],
})
export class CaptchaModule {}
