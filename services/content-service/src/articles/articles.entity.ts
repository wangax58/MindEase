import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

export enum ArticleCategory {
  ANXIETY = 'anxiety',
  DEPRESSION = 'depression',
  STRESS = 'stress',
  RELATIONSHIP = 'relationship',
  SELF_GROWTH = 'self_growth',
  SLEEP = 'sleep',
  EMOTION = 'emotion',
  GENERAL = 'general',
}

@Entity('articles')
@Index(['category', 'isPublished'])
@Index(['authorId'])
export class Article {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  title: string;

  @Column({ length: 500 })
  summary: string;

  @Column('text')
  content: string;

  @Column({ length: 500, nullable: true })
  coverImage: string;

  @Column({
    type: 'enum',
    enum: ArticleCategory,
    default: ArticleCategory.GENERAL,
  })
  category: ArticleCategory;

  @Column('simple-array')
  tags: string[];

  @Column({ name: 'authorId', length: 100 })
  authorId: string;

  @Column({ length: 100 })
  authorName: string;

  @Column({ default: true })
  isPublished: boolean;

  @Column({ type: 'int', default: 0 })
  viewCount: number;

  @Column({ type: 'int', default: 0 })
  likeCount: number;

  @Column({ type: 'int', default: 0 })
  commentCount: number;

  @Column({ type: 'int', default: 0 })
  readTime: number; // 阅读时长（分钟）

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}