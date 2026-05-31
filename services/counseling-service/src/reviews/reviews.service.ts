import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './reviews.entity';
import { CounselorsService } from '../counselors/counselors.service';
import { CreateReviewDto } from './dto/review.dto';

interface ReviewFilters {
  page: number;
  limit: number;
}

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private reviewsRepository: Repository<Review>,
    private counselorsService: CounselorsService,
  ) {}

  async create(userId: string, createReviewDto: CreateReviewDto) {
    // 验证咨询师是否存在
    await this.counselorsService.findOne(createReviewDto.counselorId);

    // 检查是否已经评价过该预约
    const existingReview = await this.reviewsRepository.findOne({
      where: {
        appointmentId: createReviewDto.appointmentId,
        userId,
      },
    });

    if (existingReview) {
      throw new BadRequestException('该预约已经评价过');
    }

    const review = this.reviewsRepository.create({
      userId,
      counselorId: createReviewDto.counselorId,
      appointmentId: createReviewDto.appointmentId,
      rating: createReviewDto.rating,
      comment: createReviewDto.comment,
      tags: createReviewDto.tags || [],
      isAnonymous: createReviewDto.isAnonymous ?? true,
    });

    const savedReview = await this.reviewsRepository.save(review);

    // 更新咨询师评分
    await this.counselorsService.updateRating(createReviewDto.counselorId);

    return this.reviewsRepository.findOne({
      where: { id: savedReview.id },
      relations: ['counselor'],
    });
  }

  async findByCounselor(counselorId: string, filters: ReviewFilters) {
    const { page, limit } = filters;
    const skip = (page - 1) * limit;

    const queryBuilder = this.reviewsRepository
      .createQueryBuilder('review')
      .leftJoinAndSelect('review.counselor', 'counselor')
      .where('review.counselorId = :counselorId', { counselorId })
      .andWhere('review.isVisible = :isVisible', { isVisible: true })
      .orderBy('review.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    // 如果是匿名评价，隐藏用户信息
    const sanitizedData = data.map((review) => {
      if (review.isAnonymous) {
        return {
          ...review,
          userId: undefined,
        };
      }
      return review;
    });

    // 计算评分统计
    const stats = await this.reviewsRepository
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'avgRating')
      .addSelect('COUNT(review.id)', 'totalReviews')
      .addSelect('SUM(CASE WHEN review.rating = 5 THEN 1 ELSE 0 END)', 'fiveStars')
      .addSelect('SUM(CASE WHEN review.rating = 4 THEN 1 ELSE 0 END)', 'fourStars')
      .addSelect('SUM(CASE WHEN review.rating = 3 THEN 1 ELSE 0 END)', 'threeStars')
      .addSelect('SUM(CASE WHEN review.rating = 2 THEN 1 ELSE 0 END)', 'twoStars')
      .addSelect('SUM(CASE WHEN review.rating = 1 THEN 1 ELSE 0 END)', 'oneStar')
      .where('review.counselorId = :counselorId', { counselorId })
      .andWhere('review.isVisible = :isVisible', { isVisible: true })
      .getRawOne();

    return {
      data: sanitizedData,
      stats: {
        avgRating: parseFloat(stats.avgRating) || 0,
        totalReviews: parseInt(stats.totalReviews, 10) || 0,
        distribution: {
          five: parseInt(stats.fiveStars, 10) || 0,
          four: parseInt(stats.fourStars, 10) || 0,
          three: parseInt(stats.threeStars, 10) || 0,
          two: parseInt(stats.twoStars, 10) || 0,
          one: parseInt(stats.oneStar, 10) || 0,
        },
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}