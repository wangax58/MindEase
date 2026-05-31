import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Appointment, AppointmentStatus } from './appointments.entity';
import { CounselorsService } from '../counselors/counselors.service';
import { CreateAppointmentDto, UpdateAppointmentStatusDto } from './dto/appointment.dto';

interface AppointmentFilters {
  status?: string;
  page: number;
  limit: number;
}

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectRepository(Appointment)
    private appointmentsRepository: Repository<Appointment>,
    private counselorsService: CounselorsService,
    private dataSource: DataSource,
  ) {}

  async create(userId: string, createAppointmentDto: CreateAppointmentDto) {
    // 验证咨询师是否存在
    const counselor = await this.counselorsService.findOne(createAppointmentDto.counselorId);

    if (!counselor.isAvailable) {
      throw new BadRequestException('该咨询师暂不可预约');
    }

    // 检查时间段是否可用
    const existingAppointment = await this.appointmentsRepository.findOne({
      where: {
        counselorId: createAppointmentDto.counselorId,
        appointmentDate: new Date(createAppointmentDto.appointmentDate),
        startTime: createAppointmentDto.startTime,
        status: AppointmentStatus.PENDING,
      },
    });

    if (existingAppointment) {
      throw new BadRequestException('该时间段已被预约');
    }

    const appointment = this.appointmentsRepository.create({
      userId,
      counselorId: createAppointmentDto.counselorId,
      appointmentDate: createAppointmentDto.appointmentDate,
      startTime: createAppointmentDto.startTime,
      endTime: createAppointmentDto.endTime,
      reason: createAppointmentDto.reason,
      price: counselor.pricePerSession,
      status: AppointmentStatus.PENDING,
    });

    const savedAppointment = await this.appointmentsRepository.save(appointment);

    // 返回包含咨询师信息的预约
    return this.appointmentsRepository.findOne({
      where: { id: savedAppointment.id },
      relations: ['counselor'],
    });
  }

  async findByUser(userId: string, filters: AppointmentFilters) {
    const { status, page, limit } = filters;
    const skip = (page - 1) * limit;

    const queryBuilder = this.appointmentsRepository
      .createQueryBuilder('appointment')
      .leftJoinAndSelect('appointment.counselor', 'counselor')
      .where('appointment.userId = :userId', { userId });

    if (status) {
      queryBuilder.andWhere('appointment.status = :status', { status });
    }

    queryBuilder
      .orderBy('appointment.appointmentDate', 'DESC')
      .addOrderBy('appointment.startTime', 'DESC')
      .skip(skip)
      .take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateStatus(id: string, userId: string, updateStatusDto: UpdateAppointmentStatusDto) {
    const appointment = await this.appointmentsRepository.findOne({
      where: { id },
      relations: ['counselor'],
    });

    if (!appointment) {
      throw new NotFoundException('预约不存在');
    }

    // 验证用户权限（用户本人或咨询师可以更新状态）
    if (appointment.userId !== userId) {
      throw new ForbiddenException('无权操作此预约');
    }

    const newStatus = updateStatusDto.status as AppointmentStatus;

    // 状态转换验证
    const validTransitions: Record<AppointmentStatus, AppointmentStatus[]> = {
      [AppointmentStatus.PENDING]: [AppointmentStatus.CONFIRMED, AppointmentStatus.CANCELLED],
      [AppointmentStatus.CONFIRMED]: [AppointmentStatus.IN_PROGRESS, AppointmentStatus.CANCELLED],
      [AppointmentStatus.IN_PROGRESS]: [AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED],
      [AppointmentStatus.COMPLETED]: [],
      [AppointmentStatus.CANCELLED]: [],
    };

    if (!validTransitions[appointment.status].includes(newStatus)) {
      throw new BadRequestException(`无法从 ${appointment.status} 状态转换到 ${newStatus} 状态`);
    }

    // 更新预约
    const updateData: Partial<Appointment> = {
      status: newStatus,
    };

    if (updateStatusDto.cancelReason) {
      updateData.cancelReason = updateStatusDto.cancelReason;
    }

    if (updateStatusDto.notes) {
      updateData.notes = updateStatusDto.notes;
    }

    await this.appointmentsRepository.update(id, updateData);

    // 如果预约完成，增加咨询师的预约计数
    if (newStatus === AppointmentStatus.COMPLETED) {
      await this.counselorsService.incrementAppointmentCount(appointment.counselorId);
    }

    return this.appointmentsRepository.findOne({
      where: { id },
      relations: ['counselor'],
    });
  }
}