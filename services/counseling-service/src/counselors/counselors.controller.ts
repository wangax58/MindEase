import { Controller, Get, Param, Query, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { CounselorsService } from './counselors.service';

@ApiTags('counselors')
@Controller('counselors')
export class CounselorsController {
  constructor(private readonly counselorsService: CounselorsService) {}

  @Get()
  @ApiOperation({ summary: '获取咨询师列表', description: '获取咨询师列表，支持分页和筛选' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: '页码，默认1' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '每页数量，默认10' })
  @ApiQuery({ name: 'specialty', required: false, type: String, description: '专业领域筛选' })
  @ApiQuery({ name: 'minPrice', required: false, type: Number, description: '最低价格' })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number, description: '最高价格' })
  @ApiQuery({ name: 'rating', required: false, type: Number, description: '最低评分' })
  @ApiResponse({ status: 200, description: '成功获取咨询师列表' })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('specialty') specialty?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('rating') rating?: string,
  ) {
    const filters = {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      specialty,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      rating: rating ? parseFloat(rating) : undefined,
    };
    return this.counselorsService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取咨询师详情', description: '根据ID获取咨询师详细信息' })
  @ApiResponse({ status: 200, description: '成功获取咨询师详情' })
  @ApiResponse({ status: 404, description: '咨询师不存在' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.counselorsService.findOne(id);
  }
}