import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ProfilesService } from './profiles.service';
import { ProfilesController } from './profiles.controller';
import { Profile } from './profiles.entity';
import { User } from '../users/users.entity';
import { AuthGuard } from '../auth/auth.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Profile, User]),
    JwtModule.registerAsync({
      useFactory: async () => ({
        secret: process.env.JWT_SECRET || 'mindease-secret-key',
        signOptions: {
          expiresIn: process.env.JWT_EXPIRES_IN || '2h',
        },
      }),
    }),
  ],
  providers: [ProfilesService, AuthGuard],
  controllers: [ProfilesController],
  exports: [ProfilesService],
})
export class ProfilesModule {}
