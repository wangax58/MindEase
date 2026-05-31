import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { Counselor } from '../counselors/counselors.entity';

@Entity('reviews')
@Index(['counselorId', 'userId'])
export class Review {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'userId' })
  userId: string;

  @Column({ name: 'counselorId' })
  counselorId: string;

  @ManyToOne(() => Counselor, (counselor) => counselor.reviews)
  @JoinColumn({ name: 'counselorId' })
  counselor: Counselor;

  @Column({ name: 'appointmentId' })
  appointmentId: string;

  @Column({ type: 'int' })
  rating: number;

  @Column({ length: 1000, nullable: true })
  comment: string;

  @Column('simple-array', { nullable: true })
  tags: string[];

  @Column({ default: true })
  isAnonymous: boolean;

  @Column({ default: true })
  isVisible: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}