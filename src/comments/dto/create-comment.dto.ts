import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateCommentDto {
  @ApiProperty({
    description: 'Latin letters and digits only.',
    example: 'JohnDoe42',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9]+$/, {
    message: 'User Name may contain only Latin letters and digits.',
  })
  @MaxLength(64)
  userName!: string;

  @ApiProperty({ example: 'john@example.com' })
  @IsEmail({}, { message: 'A valid e-mail is required.' })
  @MaxLength(254)
  email!: string;

  @ApiPropertyOptional({ example: 'https://example.com' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === '' ? undefined : value,
  )
  @Matches(/^https?:\/\/.+/i, {
    message: 'Home page must be a valid http(s) URL.',
  })
  @MaxLength(2048)
  homePage?: string;

  @ApiProperty({
    description:
      'Message text. Allowed tags: <a href title>, <code>, <i>, <strong>.',
    example: 'Hello <strong>world</strong>!',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20000)
  text!: string;

  @ApiPropertyOptional({ description: 'Parent comment id for a reply.' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === '' || value === undefined ? undefined : Number(value),
  )
  @IsInt()
  @Min(1)
  parentId?: number;

  @ApiProperty({ description: 'Signed CAPTCHA token from GET /api/captcha.' })
  @IsString()
  @IsNotEmpty()
  captchaToken!: string;

  @ApiProperty({ description: 'Text the user read from the CAPTCHA image.' })
  @IsString()
  @IsNotEmpty()
  captchaText!: string;
}
