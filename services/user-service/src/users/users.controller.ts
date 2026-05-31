import {
  Controller,
  Get,
  Put,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '../auth/auth.guard';
import { UpdateProfileDto } from '../profiles/dto/update-profile.dto';
import { ProfilesService } from '../profiles/profiles.service';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly profilesService: ProfilesService,
  ) {}

  @Get('profile')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getProfile(@Request() req) {
    const userId = req.user.userId;
    const user = await this.usersService.findUserWithProfile(userId);

    return {
      code: 0,
      message: '获取成功',
      data: {
        id: user.id,
        phone: user.phone,
        role: user.role,
        status: user.status,
        isProfileCompleted: user.isProfileCompleted,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        profile: user.profile || null,
      },
    };
  }

  @Put('profile')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async updateProfile(
    @Request() req,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    const userId = req.user.userId;
    const profile = await this.profilesService.updateOrCreate(
      userId,
      updateProfileDto,
    );

    // 更新用户画像完成状态
    await this.usersService.updateProfileStatus(userId, true);

    return {
      code: 0,
      message: '更新成功',
      data: profile,
    };
  }
}
