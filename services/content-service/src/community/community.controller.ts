import { Controller, Get, Post, Body, Param, Query, Headers, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery } from '@nestjs/swagger';
import { CommunityService } from './community.service';
import { CreatePostDto } from './dto/post.dto';
import { PostCategory } from './community.entity';

@ApiTags('community')
@Controller('community')
export class CommunityController {
  constructor(private readonly communityService: CommunityService) {}

  @Post('posts')
  @ApiOperation({ summary: '发布社区帖子', description: '发布社区帖子（支持匿名发布）' })
  @ApiHeader({ name: 'x-user-id', description: '用户ID', required: true })
  @ApiResponse({ status: 201, description: '帖子发布成功' })
  @ApiResponse({ status: 400, description: '请求参数错误' })
  async createPost(
    @Body() createPostDto: CreatePostDto,
    @Headers('x-user-id') userId: string,
  ) {
    return this.communityService.createPost(userId, createPostDto);
  }

  @Get('posts')
  @ApiOperation({ summary: '获取社区帖子列表', description: '获取社区帖子列表，支持分页和筛选' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: '页码，默认1' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '每页数量，默认10' })
  @ApiQuery({ name: 'category', required: false, enum: PostCategory, description: '帖子分类' })
  @ApiQuery({ name: 'isFeatured', required: false, type: Boolean, description: '是否精选' })
  @ApiQuery({ name: 'search', required: false, type: String, description: '搜索关键词' })
  @ApiResponse({ status: 200, description: '成功获取帖子列表' })
  async findAllPosts(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('category') category?: PostCategory,
    @Query('isFeatured') isFeatured?: string,
    @Query('search') search?: string,
  ) {
    const filters = {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      category,
      isFeatured: isFeatured === 'true' ? true : undefined,
      search,
    };
    return this.communityService.findAllPosts(filters);
  }

  @Get('posts/:id')
  @ApiOperation({ summary: '获取帖子详情', description: '根据ID获取帖子详细信息' })
  @ApiResponse({ status: 200, description: '成功获取帖子详情' })
  @ApiResponse({ status: 404, description: '帖子不存在' })
  async findPostById(@Param('id', ParseUUIDPipe) id: string) {
    return this.communityService.findPostById(id);
  }
}