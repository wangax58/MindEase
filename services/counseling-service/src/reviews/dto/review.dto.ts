import { IsNotEmpty, IsUUID, IsInt, Min, Max, IsString, IsOptional, MaxLength, IsBoolean, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReviewDto {
  @ApiProperty({ description: '咨询师ID', example: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  counselorId: string;

  @ApiProperty({ description: '预约ID', example: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  appointmentId: string;

  @ApiProperty({ description: '评分 (1-5)', minimum: 1, maximum: 5, example: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  @IsNotEmpty()
  rating: number;

  @ApiPropertyOptional({ description: '评价内容', maxLength: 1000 })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  comment?: string;

  @ApiPropertyOptional({ description: '评价标签', type: [String], example: ['专业', '耐心'] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiPropertyOptional({ description: '是否匿名', default: true })
  @IsBoolean()
  @IsOptional()
  isAnonymous?: boolean;
}