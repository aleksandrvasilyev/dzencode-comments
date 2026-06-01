import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class PreviewCommentDto {
  @ApiProperty({ example: 'Check this <code>snippet</code>.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20000)
  text!: string;
}

export class PreviewCommentResponseDto {
  valid: boolean;
  error?: string;
  html: string;
}
