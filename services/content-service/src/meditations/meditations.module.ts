import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MeditationsController } from './meditations.controller';
import { MeditationsService } from './meditations.service';
import { Meditation } from './meditations.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Meditation])],
  controllers: [MeditationsController],
  providers: [MeditationsService],
  exports: [MeditationsService],
})
export class MeditationsModule {}