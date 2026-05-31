import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Article, ArticleCategory } from './articles.entity';

interface ArticleFilters {
  page: number;
  limit: number;
  category?: ArticleCategory;
  tag?: string;
  search?: string;
}

@Injectable()
export class ArticlesService {
  constructor(
    @InjectRepository(Article)
    private articlesRepository: Repository<Article>,
  ) {}

  async findAll(filters: ArticleFilters) {
    const { page, limit, category, tag, search } = filters;
    const skip = (page - 1) * limit;

    const queryBuilder = this.articlesRepository
      .createQueryBuilder('article')
      .where('article.isPublished = :isPublished', { isPublished: true });

    if (category) {
      queryBuilder.andWhere('article.category = :category', { category });
    }

    if (tag) {
      queryBuilder.andWhere(':tag = ANY(article.tags)', { tag });
    }

    if (search) {
      queryBuilder.andWhere(
        '(article.title ILIKE :search OR article.summary ILIKE :search OR article.content ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    queryBuilder
      .orderBy('article.createdAt', 'DESC')
      .addOrderBy('article.viewCount', 'DESC')
      .skip(skip)
      .take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const article = await this.articlesRepository.findOne({
      where: { id, isPublished: true },
    });

    if (!article) {
      throw new NotFoundException('文章不存在');
    }

    // 增加阅读计数
    await this.articlesRepository.increment({ id }, 'viewCount', 1);

    return article;
  }

  async incrementLikeCount(id: string) {
    await this.articlesRepository.increment({ id }, 'likeCount', 1);
  }

  async incrementCommentCount(id: string) {
    await this.articlesRepository.increment({ id }, 'commentCount', 1);
  }
}