import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { User } from './users.entity';
import { Profile } from '../profiles/profiles.entity';
import { AuthGuard } from '../auth/auth.guard';
import { ProfilesModule } from '../profiles/profiles.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Profile]),
    JwtModule.registerAsync({
      useFactory: async () => ({
        secret: process.env.JWT_SECRET || 'mindease-secret-key',
        signOptions: {
          expiresIn: process.env.JWT_EXPIRES_IN || '2h',
        },
      }),
    }),
    ProfilesModule,
  ],
  providers: [UsersService, AuthGuard],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
