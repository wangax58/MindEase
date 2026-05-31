import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Counselor } from './counselors.entity';

interface CounselorFilters {
  page: number;
  limit: number;
  specialty?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
}

@Injectable()
export class CounselorsService {
  constructor(
    @InjectRepository(Counselor)
    private counselorsRepository: Repository<Counselor>,
  ) {}

  async findAll(filters: CounselorFilters) {
    const { page, limit, specialty, minPrice, maxPrice, rating } = filters;
    const skip = (page - 1) * limit;

    const queryBuilder = this.counselorsRepository
      .createQueryBuilder('counselor')
      .where('counselor.isAvailable = :isAvailable', { isAvailable: true })
      .andWhere('counselor.isVerified = :isVerified', { isVerified: true });

    if (specialty) {
      queryBuilder.andWhere(':specialty = ANY(counselor.specialties)', { specialty });
    }

    if (minPrice !== undefined) {
      queryBuilder.andWhere('counselor.pricePerSession >= :minPrice', { minPrice });
    }

    if (maxPrice !== undefined) {
      queryBuilder.andWhere('counselor.pricePerSession <= :maxPrice', { maxPrice });
    }

    if (rating !== undefined) {
      queryBuilder.andWhere('counselor.rating >= :rating', { rating });
    }

    queryBuilder
      .orderBy('counselor.rating', 'DESC')
      .addOrderBy('counselor.appointmentCount', 'DESC')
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
    const counselor = await this.counselorsRepository.findOne({
      where: { id },
      relations: ['reviews'],
    });

    if (!counselor) {
      throw new NotFoundException(`咨询师 ID ${id} 不存在`);
    }

    return counselor;
  }

  async updateRating(counselorId: string) {
    const result = await this.counselorsRepository
      .createQueryBuilder('counselor')
      .leftJoin('counselor.reviews', 'review')
      .select('AVG(review.rating)', 'avgRating')
      .addSelect('COUNT(review.id)', 'reviewCount')
      .where('counselor.id = :counselorId', { counselorId })
      .getRawOne();

    if (result) {
      await this.counselorsRepository.update(counselorId, {
        rating: parseFloat(result.avgRating) || 0,
        reviewCount: parseInt(result.reviewCount, 10) || 0,
      });
    }
  }

  async incrementAppointmentCount(counselorId: string) {
    await this.counselorsRepository.increment({ id: counselorId }, 'appointmentCount', 1);
  }
}