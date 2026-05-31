import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './users.entity';
import { Profile } from '../profiles/profiles.entity';

interface CreateUserData {
  email: string;
  nickname: string;
  password: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Profile)
    private readonly profileRepository: Repository<Profile>,
  ) {}

  /**
   * 创建用户
   */
  async create(data: CreateUserData): Promise<User> {
    const user = this.userRepository.create(data);
    return await this.userRepository.save(user);
  }

  /**
   * 根据邮箱查找用户
   */
  async findByEmail(email: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { email },
      relations: ['profile'],
    });
  }

  /**
   * 根据ID查找用户
   */
  async findById(id: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { id },
      relations: ['profile'],
    });
  }

  /**
   * 获取用户完整信息（包括画像）
   */
  async findUserWithProfile(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['profile'],
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    return user;
  }

  /**
   * 更新用户画像完成状态
   */
  async updateProfileStatus(id: string, isCompleted: boolean): Promise<void> {
    await this.userRepository.update(id, {
      isProfileCompleted: isCompleted,
    });
  }

  /**
   * 更新用户信息
   */
  async update(id: string, data: Partial<User>): Promise<User> {
    await this.userRepository.update(id, data);
    return await this.findById(id);
  }

  /**
   * 删除用户
   */
  async remove(id: string): Promise<void> {
    await this.userRepository.delete(id);
  }
}
