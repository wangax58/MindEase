import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Meditation, MeditationType, MeditationLevel } from './meditations.entity';

interface MeditationFilters {
  page: number;
  limit: number;
  type?: MeditationType;
  level?: MeditationLevel;
  durationMin?: number;
  durationMax?: number;
  isFree?: boolean;
}

@Injectable()
export class MeditationsService {
  constructor(
    @InjectRepository(Meditation)
    private meditationsRepository: Repository<Meditation>,
  ) {}

  async findAll(filters: MeditationFilters) {
    const { page, limit, type, level, durationMin, durationMax, isFree } = filters;
    const skip = (page - 1) * limit;

    const queryBuilder = this.meditationsRepository
      .createQueryBuilder('meditation')
      .where('meditation.isPublished = :isPublished', { isPublished: true });

    if (type) {
      queryBuilder.andWhere('meditation.type = :type', { type });
    }

    if (level) {
      queryBuilder.andWhere('meditation.level = :level', { level });
    }

    if (durationMin !== undefined) {
      queryBuilder.andWhere('meditation.duration >= :durationMin', { durationMin });
    }

    if (durationMax !== undefined) {
      queryBuilder.andWhere('meditation.duration <= :durationMax', { durationMax });
    }

    if (isFree !== undefined) {
      queryBuilder.andWhere('meditation.isFree = :isFree', { isFree });
    }

    queryBuilder
      .orderBy('meditation.rating', 'DESC')
      .addOrderBy('meditation.playCount', 'DESC')
      .skip(skip)
      .take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    // 格式化时长显示
    const formattedData = data.map((meditation) => ({
      ...meditation,
      durationMinutes: Math.floor(meditation.duration / 60),
      durationSeconds: meditation.duration % 60,
    }));

    return {
      data: formattedData,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const meditation = await this.meditationsRepository.findOne({
      where: { id, isPublished: true },
    });

    if (!meditation) {
      throw new NotFoundException('冥想音频不存在');
    }

    // 增加播放计数
    await this.meditationsRepository.increment({ id }, 'playCount', 1);

    return {
      ...meditation,
      durationMinutes: Math.floor(meditation.duration / 60),
      durationSeconds: meditation.duration % 60,
    };
  }

  async incrementFavoriteCount(id: string) {
    await this.meditationsRepository.increment({ id }, 'favoriteCount', 1);
  }

  async decrementFavoriteCount(id: string) {
    await this.meditationsRepository.decrement({ id }, 'favoriteCount', 1);
  }

  async incrementLikeCount(id: string) {
    await this.meditationsRepository.increment({ id }, 'likeCount', 1);
  }
}