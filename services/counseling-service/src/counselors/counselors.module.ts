import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CounselorsController } from './counselors.controller';
import { CounselorsService } from './counselors.service';
import { Counselor } from './counselors.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Counselor])],
  controllers: [CounselorsController],
  providers: [CounselorsService],
  exports: [CounselorsService],
})
export class CounselorsModule {}