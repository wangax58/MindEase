import { IsNotEmpty, IsUUID, IsDateString, IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAppointmentDto {
  @ApiProperty({ description: '咨询师ID', example: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  counselorId: string;

  @ApiProperty({ description: '预约日期', example: '2024-01-15' })
  @IsDateString()
  @IsNotEmpty()
  appointmentDate: string;

  @ApiProperty({ description: '开始时间', example: '14:00' })
  @IsString()
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({ description: '结束时间', example: '15:00' })
  @IsString()
  @IsNotEmpty()
  endTime: string;

  @ApiPropertyOptional({ description: '咨询原因', maxLength: 500 })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  reason?: string;
}

export class UpdateAppointmentStatusDto {
  @ApiProperty({ description: '预约状态', enum: ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'] })
  @IsString()
  @IsNotEmpty()
  status: string;

  @ApiPropertyOptional({ description: '取消原因', maxLength: 500 })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  cancelReason?: string;

  @ApiPropertyOptional({ description: '备注', maxLength: 500 })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;
}