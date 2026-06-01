import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import sharp from 'sharp';
import { AttachmentType } from 'generated/prisma/enums';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/gif']);
const ALLOWED_TEXT_MIME = new Set(['text/plain']);

export interface ProcessedFile {
  type: AttachmentType;
  originalName: string;
  fileName: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
}

@Injectable()
export class FilesService {
  private readonly uploadDir: string;
  private readonly maxTextBytes: number;
  private readonly maxWidth: number;
  private readonly maxHeight: number;

  constructor(private readonly config: ConfigService) {
    this.uploadDir = this.config.get<string>('uploads.dir') ?? 'uploads';
    this.maxTextBytes =
      this.config.get<number>('uploads.maxTextFileBytes') ?? 100 * 1024;
    this.maxWidth = this.config.get<number>('uploads.imageMaxWidth') ?? 320;
    this.maxHeight = this.config.get<number>('uploads.imageMaxHeight') ?? 240;
  }

  async process(file: Express.Multer.File): Promise<ProcessedFile> {
    await this.ensureUploadDir();

    if (ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      return this.processImage(file);
    }

    if (
      ALLOWED_TEXT_MIME.has(file.mimetype) ||
      extname(file.originalname).toLowerCase() === '.txt'
    ) {
      return this.processText(file);
    }

    throw new BadRequestException(
      'Unsupported file type. Allowed: JPG, GIF, PNG images or a TXT file.',
    );
  }

  private async processImage(
    file: Express.Multer.File,
  ): Promise<ProcessedFile> {
    const pipeline = sharp(file.buffer, {
      animated: file.mimetype === 'image/gif',
    }).resize({
      width: this.maxWidth,
      height: this.maxHeight,
      fit: 'inside',
      withoutEnlargement: true,
    });

    const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });

    const fileName = `${randomUUID()}${this.extensionForMime(file.mimetype)}`;
    await writeFile(join(this.uploadDir, fileName), data);

    return {
      type: AttachmentType.IMAGE,
      originalName: file.originalname,
      fileName,
      mimeType: file.mimetype,
      size: data.length,
      width: info.width,
      height: info.height,
    };
  }

  private async processText(file: Express.Multer.File): Promise<ProcessedFile> {
    if (extname(file.originalname).toLowerCase() !== '.txt') {
      throw new BadRequestException('Only .txt text files are allowed.');
    }
    if (file.size > this.maxTextBytes) {
      throw new BadRequestException(
        `Text file is too large. Max ${Math.floor(this.maxTextBytes / 1024)} KB.`,
      );
    }

    const fileName = `${randomUUID()}.txt`;
    await writeFile(join(this.uploadDir, fileName), file.buffer);

    return {
      type: AttachmentType.TEXT,
      originalName: file.originalname,
      fileName,
      mimeType: 'text/plain',
      size: file.size,
    };
  }

  private extensionForMime(mime: string): string {
    switch (mime) {
      case 'image/jpeg':
        return '.jpg';
      case 'image/png':
        return '.png';
      case 'image/gif':
        return '.gif';
      default:
        return '';
    }
  }

  private async ensureUploadDir(): Promise<void> {
    await mkdir(this.uploadDir, { recursive: true });
  }
}
