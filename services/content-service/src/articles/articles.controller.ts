import { Controller, Get, Param, Query, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { ArticlesService } from './articles.service';
import { ArticleCategory } from './articles.entity';

@ApiTags('articles')
@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Get()
  @ApiOperation({ summary: '获取文章列表', description: '获取心理健康文章列表，支持分页和分类筛选' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: '页码，默认1' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '每页数量，默认10' })
  @ApiQuery({ name: 'category', required: false, enum: ArticleCategory, description: '文章分类' })
  @ApiQuery({ name: 'tag', required: false, type: String, description: '标签筛选' })
  @ApiQuery({ name: 'search', required: false, type: String, description: '搜索关键词' })
  @ApiResponse({ status: 200, description: '成功获取文章列表' })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('category') category?: ArticleCategory,
    @Query('tag') tag?: string,
    @Query('search') search?: string,
  ) {
    const filters = {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      category,
      tag,
      search,
    };
    return this.articlesService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取文章详情', description: '根据ID获取文章详细内容' })
  @ApiResponse({ status: 200, description: '成功获取文章详情' })
  @ApiResponse({ status: 404, description: '文章不存在' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.articlesService.findOne(id);
  }
}