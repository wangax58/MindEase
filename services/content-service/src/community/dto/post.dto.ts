import { IsNotEmpty, IsString, IsOptional, MaxLength, IsBoolean, IsArray, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PostCategory } from '../community.entity';

export class CreatePostDto {
  @ApiProperty({ description: '帖子标题', maxLength: 200, example: '最近感觉很焦虑，不知道该怎么办' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @ApiProperty({ description: '帖子内容' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({ description: '帖子分类', enum: PostCategory, example: PostCategory.ANXIETY })
  @IsEnum(PostCategory)
  @IsNotEmpty()
  category: PostCategory;

  @ApiPropertyOptional({ description: '标签', type: [String], example: ['焦虑', '求助'] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiPropertyOptional({ description: '是否匿名发布', default: true })
  @IsBoolean()
  @IsOptional()
  isAnonymous?: boolean;
}