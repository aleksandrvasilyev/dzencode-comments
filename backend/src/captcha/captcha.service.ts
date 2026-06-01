import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { CaptchaResponseDto } from './dto/captcha.response.dto';
import svgCaptcha from 'svg-captcha';
import { CaptchaTokenPayload, VerifyTokenPayload } from './types';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class CaptchaService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  generate(): CaptchaResponseDto {
    const captcha = svgCaptcha.create({
      size: 5,
      noise: 3,
      ignoreChars: '0o1ilI',
      color: true,
      background: '#f2f4f8',
    });

    const token = this.jwt.sign(
      {
        h: this.hash(captcha.text),
      } satisfies CaptchaTokenPayload,
      {
        secret: this.config.get<string>('captcha.secret'),
        expiresIn: this.config.get<number>('captcha.ttlSeconds'),
      },
    );

    return { token, image: captcha.data };
  }

  verify(data: VerifyTokenPayload): void {
    const { token, answer } = data;

    if (!token || !answer) {
      throw new BadRequestException('CAPTCHA token and answer are required!');
    }

    let payload: CaptchaTokenPayload;

    try {
      payload = this.jwt.verify<CaptchaTokenPayload>(token, {
        secret: this.config.get<string>('captcha.secret'),
      });
    } catch {
      throw new BadRequestException('CAPTCHA has expired. Please refresh it.');
    }

    if (payload.h !== this.hash(answer)) {
      throw new BadRequestException('Incorrect CAPTCHA');
    }
  }

  private hash(value: string): string {
    return createHash('sha256')
      .update(value.trim().toLowerCase())
      .digest('hex');
  }
}
