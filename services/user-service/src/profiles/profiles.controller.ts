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
import { ProfilesService } from './profiles.service';
import { AuthGuard } from '../auth/auth.guard';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get()
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getProfile(@Request() req) {
    const userId = req.user.userId;
    const profile = await this.profilesService.findByUserId(userId);

    return {
      code: 0,
      message: '获取成功',
      data: profile || null,
    };
  }

  @Put()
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

    return {
      code: 0,
      message: '更新成功',
      data: profile,
    };
  }
}
