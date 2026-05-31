import { Controller, Get, Post, Body, Query, Headers, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/review.dto';

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @ApiOperation({ summary: '提交评价', description: '为已完成的咨询预约提交评价' })
  @ApiHeader({ name: 'x-user-id', description: '用户ID', required: true })
  @ApiResponse({ status: 201, description: '评价提交成功' })
  @ApiResponse({ status: 400, description: '请求参数错误或预约未完成' })
  @ApiResponse({ status: 404, description: '预约不存在' })
  async create(
    @Body() createReviewDto: CreateReviewDto,
    @Headers('x-user-id') userId: string,
  ) {
    return this.reviewsService.create(userId, createReviewDto);
  }

  @Get()
  @ApiOperation({ summary: '获取评价列表', description: '获取咨询师的评价列表' })
  @ApiQuery({ name: 'counselorId', required: true, description: '咨询师ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: '页码' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '每页数量' })
  @ApiResponse({ status: 200, description: '成功获取评价列表' })
  async findAll(
    @Query('counselorId', ParseUUIDPipe) counselorId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const filters = {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
    };
    return this.reviewsService.findByCounselor(counselorId, filters);
  }
}