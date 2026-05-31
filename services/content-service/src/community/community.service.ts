import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CommunityPost, PostCategory } from './community.entity';
import { CreatePostDto } from './dto/post.dto';

interface PostFilters {
  page: number;
  limit: number;
  category?: PostCategory;
  isFeatured?: boolean;
  search?: string;
}

@Injectable()
export class CommunityService {
  constructor(
    @InjectRepository(CommunityPost)
    private postsRepository: Repository<CommunityPost>,
  ) {}

  async createPost(userId: string, createPostDto: CreatePostDto) {
    const post = this.postsRepository.create({
      userId,
      title: createPostDto.title,
      content: createPostDto.content,
      category: createPostDto.category,
      tags: createPostDto.tags || [],
      isAnonymous: createPostDto.isAnonymous ?? true,
      isPublished: true,
    });

    const savedPost = await this.postsRepository.save(post);

    // 如果是匿名发布，隐藏用户信息
    if (savedPost.isAnonymous) {
      return {
        ...savedPost,
        userId: undefined,
        authorInfo: {
          nickname: '匿名用户',
          avatar: null,
        },
      };
    }

    return savedPost;
  }

  async findAllPosts(filters: PostFilters) {
    const { page, limit, category, isFeatured, search } = filters;
    const skip = (page - 1) * limit;

    const queryBuilder = this.postsRepository
      .createQueryBuilder('post')
      .where('post.isPublished = :isPublished', { isPublished: true });

    if (category) {
      queryBuilder.andWhere('post.category = :category', { category });
    }

    if (isFeatured !== undefined) {
      queryBuilder.andWhere('post.isFeatured = :isFeatured', { isFeatured });
    }

    if (search) {
      queryBuilder.andWhere(
        '(post.title ILIKE :search OR post.content ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    queryBuilder
      .orderBy('post.isFeatured', 'DESC')
      .addOrderBy('post.createdAt', 'DESC')
      .addOrderBy('post.supportCount', 'DESC')
      .skip(skip)
      .take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    // 处理匿名帖子
    const sanitizedData = data.map((post) => {
      if (post.isAnonymous) {
        return {
          ...post,
          userId: undefined,
          authorInfo: {
            nickname: '匿名用户',
            avatar: null,
          },
        };
      }
      return post;
    });

    return {
      data: sanitizedData,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findPostById(id: string) {
    const post = await this.postsRepository.findOne({
      where: { id, isPublished: true },
    });

    if (!post) {
      throw new NotFoundException('帖子不存在');
    }

    // 增加阅读计数
    await this.postsRepository.increment({ id }, 'viewCount', 1);

    // 处理匿名帖子
    if (post.isAnonymous) {
      return {
        ...post,
        userId: undefined,
        authorInfo: {
          nickname: '匿名用户',
          avatar: null,
        },
      };
    }

    return post;
  }

  async incrementLikeCount(id: string) {
    await this.postsRepository.increment({ id }, 'likeCount', 1);
  }

  async incrementSupportCount(id: string) {
    await this.postsRepository.increment({ id }, 'supportCount', 1);
  }

  async incrementCommentCount(id: string) {
    await this.postsRepository.increment({ id }, 'commentCount', 1);
  }

  async setFeatured(id: string, isFeatured: boolean) {
    await this.postsRepository.update(id, { isFeatured });
  }
}