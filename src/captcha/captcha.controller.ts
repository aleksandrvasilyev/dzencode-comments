import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { CaptchaResponseDto } from './dto/captcha.response.dto';
import { CaptchaService } from './captcha.service';

@ApiTags('captcha')
@Controller('captcha')
export class CaptchaController {
  constructor(private readonly captchaService: CaptchaService) {}

  @Get()
  @ApiOperation({
    summary: 'Generate a new CAPTCHA (svg + token)',
  })
  @ApiOkResponse({ type: CaptchaResponseDto })
  generate(): CaptchaResponseDto {
    return this.captchaService.generate();
  }
}
