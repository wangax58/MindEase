import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

export enum MeditationType {
  GUIDED = 'guided',      // 引导冥想
  BREATHING = 'breathing', // 呼吸练习
  RELAXATION = 'relaxation', // 放松练习
  SLEEP = 'sleep',        // 睡眠冥想
  FOCUS = 'focus',        // 专注冥想
  BODY_SCAN = 'body_scan', // 身体扫描
  MINDFULNESS = 'mindfulness', // 正念冥想
}

export enum MeditationLevel {
  BEGINNER = 'beginner',
  INTERMEDIATE = 'intermediate',
  ADVANCED = 'advanced',
}

@Entity('meditations')
@Index(['type', 'isPublished'])
@Index(['level'])
export class Meditation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  title: string;

  @Column({ length: 500 })
  description: string;

  @Column({ length: 500, nullable: true })
  coverImage: string;

  @Column({ length: 500 })
  audioUrl: string;

  @Column({ type: 'int' })
  duration: number; // 时长（秒）

  @Column({
    type: 'enum',
    enum: MeditationType,
    default: MeditationType.GUIDED,
  })
  type: MeditationType;

  @Column({
    type: 'enum',
    enum: MeditationLevel,
    default: MeditationLevel.BEGINNER,
  })
  level: MeditationLevel;

  @Column('simple-array')
  tags: string[];

  @Column({ length: 100, nullable: true })
  narrator: string; // 旁白者

  @Column({ default: true })
  isPublished: boolean;

  @Column({ default: true })
  isFree: boolean;

  @Column({ type: 'int', default: 0 })
  playCount: number;

  @Column({ type: 'int', default: 0 })
  favoriteCount: number;

  @Column({ type: 'int', default: 0 })
  likeCount: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}