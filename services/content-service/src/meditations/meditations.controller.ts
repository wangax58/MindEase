import { Controller, Get, Param, Query, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { MeditationsService } from './meditations.service';
import { MeditationType, MeditationLevel } from './meditations.entity';

@ApiTags('meditations')
@Controller('meditations')
export class MeditationsController {
  constructor(private readonly meditationsService: MeditationsService) {}

  @Get()
  @ApiOperation({ summary: '获取冥想音频列表', description: '获取冥想音频列表，支持分页和筛选' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: '页码，默认1' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '每页数量，默认10' })
  @ApiQuery({ name: 'type', required: false, enum: MeditationType, description: '冥想类型' })
  @ApiQuery({ name: 'level', required: false, enum: MeditationLevel, description: '难度等级' })
  @ApiQuery({ name: 'durationMin', required: false, type: Number, description: '最短时长（分钟）' })
  @ApiQuery({ name: 'durationMax', required: false, type: Number, description: '最长时长（分钟）' })
  @ApiQuery({ name: 'isFree', required: false, type: Boolean, description: '是否免费' })
  @ApiResponse({ status: 200, description: '成功获取冥想音频列表' })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('type') type?: MeditationType,
    @Query('level') level?: MeditationLevel,
    @Query('durationMin') durationMin?: string,
    @Query('durationMax') durationMax?: string,
    @Query('isFree') isFree?: string,
  ) {
    const filters = {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      type,
      level,
      durationMin: durationMin ? parseInt(durationMin, 10) * 60 : undefined, // 转换为秒
      durationMax: durationMax ? parseInt(durationMax, 10) * 60 : undefined,
      isFree: isFree === 'true' ? true : isFree === 'false' ? false : undefined,
    };
    return this.meditationsService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取冥想音频详情', description: '根据ID获取冥想音频详细信息' })
  @ApiResponse({ status: 200, description: '成功获取冥想音频详情' })
  @ApiResponse({ status: 404, description: '冥想音频不存在' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.meditationsService.findOne(id);
  }
}