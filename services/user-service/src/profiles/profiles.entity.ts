import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../users/users.entity';

export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other',
  PREFER_NOT_TO_SAY = 'prefer_not_to_say',
}

@Entity('profiles')
export class Profile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  userId: string;

  @OneToOne(() => User, (user) => user.profile)
  @JoinColumn({ name: 'userId' })
  user: User;

  // 基本信息
  @Column({
    type: 'enum',
    enum: Gender,
    nullable: true,
  })
  gender: Gender;

  @Column({ type: 'int', nullable: true })
  age: number;

  @Column({ length: 100, nullable: true })
  occupation: string;

  @Column({ length: 100, nullable: true })
  nickname: string;

  @Column({ length: 255, nullable: true })
  avatar: string;

  // 心理健康评估分数
  @Column({ type: 'int', nullable: true, comment: 'PHQ-9 抑郁筛查量表分数 (0-27)' })
  phq9Score: number;

  @Column({ type: 'int', nullable: true, comment: 'GAD-7 焦虑筛查量表分数 (0-21)' })
  gad7Score: number;

  // 评估时间
  @Column({ type: 'timestamp', nullable: true })
  phq9AssessedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  gad7AssessedAt: Date;

  // 个人偏好设置
  @Column({ type: 'text', nullable: true, comment: '用户偏好设置JSON' })
  preferences: string;

  // 紧急联系人
  @Column({ length: 50, nullable: true })
  emergencyContactName: string;

  @Column({ length: 20, nullable: true })
  emergencyContactPhone: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
