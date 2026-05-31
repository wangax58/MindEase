import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { Appointment } from '../appointments/appointments.entity';
import { Review } from '../reviews/reviews.entity';

@Entity('counselors')
export class Counselor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 50 })
  name: string;

  @Column({ length: 500, nullable: true })
  avatar: string;

  @Column({ length: 20 })
  gender: string;

  @Column()
  age: number;

  @Column({ length: 100 })
  title: string;

  @Column('text')
  bio: string;

  @Column('simple-array')
  specialties: string[];

  @Column('simple-array')
  qualifications: string[];

  @Column({ type: 'int', default: 0 })
  experienceYears: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ type: 'int', default: 0 })
  reviewCount: number;

  @Column({ type: 'int', default: 0 })
  appointmentCount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  pricePerSession: number;

  @Column({ length: 100 })
  language: string;

  @Column({ default: true })
  isAvailable: boolean;

  @Column({ default: true })
  isVerified: boolean;

  @OneToMany(() => Appointment, (appointment) => appointment.counselor)
  appointments: Appointment[];

  @OneToMany(() => Review, (review) => review.counselor)
  reviews: Review[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}