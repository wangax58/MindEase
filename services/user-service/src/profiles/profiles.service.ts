import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Profile } from './profiles.entity';
import { User } from '../users/users.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfilesService {
  constructor(
    @InjectRepository(Profile)
    private readonly profileRepository: Repository<Profile>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * 创建或更新用户画像
   */
  async updateOrCreate(
    userId: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<Profile> {
    // 检查用户是否存在
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 查找现有画像
    let profile = await this.profileRepository.findOne({
      where: { userId },
    });

    if (profile) {
      // 更新现有画像
      Object.assign(profile, updateProfileDto);

      // 如果更新了PHQ-9分数，记录评估时间
      if (updateProfileDto.phq9Score !== undefined) {
        profile.phq9AssessedAt = new Date();
      }

      // 如果更新了GAD-7分数，记录评估时间
      if (updateProfileDto.gad7Score !== undefined) {
        profile.gad7AssessedAt = new Date();
      }
    } else {
      // 创建新画像
      profile = this.profileRepository.create({
        userId,
        ...updateProfileDto,
        phq9AssessedAt: updateProfileDto.phq9Score !== undefined ? new Date() : null,
        gad7AssessedAt: updateProfileDto.gad7Score !== undefined ? new Date() : null,
      });
    }

    return await this.profileRepository.save(profile);
  }

  /**
   * 获取用户画像
   */
  async findByUserId(userId: string): Promise<Profile | null> {
    return await this.profileRepository.findOne({
      where: { userId },
    });
  }

  /**
   * 获取用户完整画像信息
   */
  async findUserProfile(userId: string): Promise<Profile> {
    const profile = await this.profileRepository.findOne({
      where: { userId },
      relations: ['user'],
    });

    if (!profile) {
      throw new NotFoundException('用户画像不存在');
    }

    return profile;
  }

  /**
   * 更新PHQ-9分数
   */
  async updatePhq9Score(userId: string, score: number): Promise<Profile> {
    let profile = await this.profileRepository.findOne({ where: { userId } });

    if (!profile) {
      profile = this.profileRepository.create({
        userId,
        phq9Score: score,
        phq9AssessedAt: new Date(),
      });
    } else {
      profile.phq9Score = score;
      profile.phq9AssessedAt = new Date();
    }

    return await this.profileRepository.save(profile);
  }

  /**
   * 更新GAD-7分数
   */
  async updateGad7Score(userId: string, score: number): Promise<Profile> {
    let profile = await this.profileRepository.findOne({ where: { userId } });

    if (!profile) {
      profile = this.profileRepository.create({
        userId,
        gad7Score: score,
        gad7AssessedAt: new Date(),
      });
    } else {
      profile.gad7Score = score;
      profile.gad7AssessedAt = new Date();
    }

    return await this.profileRepository.save(profile);
  }

  /**
   * 删除用户画像
   */
  async remove(userId: string): Promise<void> {
    await this.profileRepository.delete({ userId });
  }
}
