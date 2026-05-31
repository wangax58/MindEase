import { Controller, Get, Post, Put, Body, Param, Query, Headers, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto, UpdateAppointmentStatusDto } from './dto/appointment.dto';

@ApiTags('appointments')
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  @ApiOperation({ summary: '预约咨询', description: '创建新的咨询预约' })
  @ApiHeader({ name: 'x-user-id', description: '用户ID', required: true })
  @ApiResponse({ status: 201, description: '预约创建成功' })
  @ApiResponse({ status: 400, description: '请求参数错误' })
  @ApiResponse({ status: 404, description: '咨询师不存在' })
  async create(
    @Body() createAppointmentDto: CreateAppointmentDto,
    @Headers('x-user-id') userId: string,
  ) {
    return this.appointmentsService.create(userId, createAppointmentDto);
  }

  @Get()
  @ApiOperation({ summary: '获取用户预约列表', description: '获取当前用户的预约列表' })
  @ApiHeader({ name: 'x-user-id', description: '用户ID', required: true })
  @ApiQuery({ name: 'status', required: false, description: '预约状态筛选' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: '页码' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '每页数量' })
  @ApiResponse({ status: 200, description: '成功获取预约列表' })
  async findAll(
    @Headers('x-user-id') userId: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const filters = {
      status,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
    };
    return this.appointmentsService.findByUser(userId, filters);
  }

  @Put(':id/status')
  @ApiOperation({ summary: '更新预约状态', description: '更新预约的状态（确认、取消、完成等）' })
  @ApiHeader({ name: 'x-user-id', description: '用户ID', required: true })
  @ApiResponse({ status: 200, description: '状态更新成功' })
  @ApiResponse({ status: 400, description: '请求参数错误' })
  @ApiResponse({ status: 404, description: '预约不存在' })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateStatusDto: UpdateAppointmentStatusDto,
    @Headers('x-user-id') userId: string,
  ) {
    return this.appointmentsService.updateStatus(id, userId, updateStatusDto);
  }
}