import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

export enum PostCategory {
  ANXIETY = 'anxiety',
  DEPRESSION = 'depression',
  STRESS = 'stress',
  RELATIONSHIP = 'relationship',
  SELF_GROWTH = 'self_growth',
  SUPPORT = 'support',
  STORY = 'story',
  GENERAL = 'general',
}

@Entity('community_posts')
@Index(['category', 'isPublished'])
@Index(['userId'])
export class CommunityPost {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  title: string;

  @Column('text')
  content: string;

  @Column({
    type: 'enum',
    enum: PostCategory,
    default: PostCategory.GENERAL,
  })
  category: PostCategory;

  @Column('simple-array', { nullable: true })
  tags: string[];

  @Column({ name: 'userId', length: 100 })
  userId: string;

  @Column({ default: true })
  isAnonymous: boolean; // 匿名发布

  @Column({ default: true })
  isPublished: boolean;

  @Column({ type: 'int', default: 0 })
  viewCount: number;

  @Column({ type: 'int', default: 0 })
  likeCount: number;

  @Column({ type: 'int', default: 0 })
  commentCount: number;

  @Column({ type: 'int', default: 0 })
  supportCount: number; // 支持数（拥抱/鼓励）

  @Column({ default: false })
  isFeatured: boolean; // 是否精选

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}