import {
  Body,
  Post,
  Req,
  Get,
  UseInterceptors,
  UploadedFile,
  Query,
  HttpCode,
  Controller,
} from '@nestjs/common';
import { CommentsService } from './comments.service';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { MAX_UPLOAD_BYTES } from './types';
import { CreateCommentDto } from './dto/create-comment.dto';
import type { Request } from 'express';
import { QueryCommentsDto } from './dto/query-comments.dto';
import { PreviewCommentDto } from './dto/preview-comment.dto';

@ApiTags('comments')
@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a comment or a reply',
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD_BYTES } }),
  )
  create(
    @Body() dto: CreateCommentDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: Request,
  ) {
    return this.commentsService.create(dto, file, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent') ?? undefined,
    });
  }

  @Get()
  @ApiOperation({
    summary: 'List top-level comments',
  })
  findAll(@Query() query: QueryCommentsDto) {
    return this.commentsService.findTopLevel(query);
  }

  @Post('preview')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Validate and sanitize text for live preview',
  })
  preview(@Body() dto: PreviewCommentDto) {
    return this.commentsService.preview(dto.text);
  }
}
