import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';

export enum CommentSortBy {
  CreatedAt = 'createdAt',
  UserName = 'userName',
  Email = 'email',
}

export enum SortOrder {
  Asc = 'asc',
  Desc = 'desc',
}

export class QueryCommentsDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => Number(value))
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({
    enum: CommentSortBy,
    default: CommentSortBy.CreatedAt,
    description: 'Field to sort top-level comments by.',
  })
  @IsOptional()
  @IsEnum(CommentSortBy)
  sortBy: CommentSortBy = CommentSortBy.CreatedAt;

  @ApiPropertyOptional({
    enum: SortOrder,
    default: SortOrder.Desc,
    description: 'Sort direction. Default is descending (LIFO).',
  })
  @IsOptional()
  @IsEnum(SortOrder)
  order: SortOrder = SortOrder.Desc;
}
