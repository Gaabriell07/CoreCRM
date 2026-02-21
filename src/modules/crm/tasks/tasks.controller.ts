import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { ExportService } from '../../../common/services/export.service';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly exportService: ExportService,
  ) {}

  @Post()
  create(@CurrentUser() user: any, @Body() createTaskDto: CreateTaskDto) {
    return this.tasksService.create(user.companyId, user.id, createTaskDto);
  }

  @Get()
  findAll(
    @CurrentUser() user: any,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('assignedTo') assignedTo?: string,
    @Query('customerId') customerId?: string,
    @Query('dealId') dealId?: string,
  ) {
    return this.tasksService.findAll(user.companyId, {
      status,
      priority,
      assignedTo,
      customerId,
      dealId,
    });
  }

  @Get('stats')
  getStats(@CurrentUser() user: any) {
    return this.tasksService.getStats(user.companyId);
  }

  @Get('export/excel')
  async exportExcel(@CurrentUser() user: any, @Res() res: Response) {
    const tasks = await this.tasksService.findAll(user.companyId, {});

    const data = tasks.map(task => ({
      Título: task.title,
      Descripción: task.description || '',
      Estado: this.getStatusLabel(task.status),
      Prioridad: this.getPriorityLabel(task.priority),
      Cliente: task.customer?.name || '',
      Deal: task.deal?.title || '',
      'Asignado a': task.assignedUser ? `${task.assignedUser.firstName} ${task.assignedUser.lastName}` : '',
      'Fecha Vencimiento': task.dueDate ? new Date(task.dueDate).toLocaleDateString('es-PE') : '',
      'Fecha Completada': task.completedAt ? new Date(task.completedAt).toLocaleDateString('es-PE') : '',
      'Fecha de Creación': new Date(task.createdAt).toLocaleDateString('es-PE'),
    }));

    const buffer = this.exportService.toExcel(data, 'tareas');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=tareas.xlsx');
    res.send(buffer);
  }

  @Get('export/csv')
  async exportCSV(@CurrentUser() user: any, @Res() res: Response) {
    const tasks = await this.tasksService.findAll(user.companyId, {});

    const data = tasks.map(task => ({
      Título: task.title,
      Descripción: task.description || '',
      Estado: this.getStatusLabel(task.status),
      Prioridad: this.getPriorityLabel(task.priority),
      Cliente: task.customer?.name || '',
      Deal: task.deal?.title || '',
      'Asignado a': task.assignedUser ? `${task.assignedUser.firstName} ${task.assignedUser.lastName}` : '',
      'Fecha Vencimiento': task.dueDate ? new Date(task.dueDate).toLocaleDateString('es-PE') : '',
      'Fecha Completada': task.completedAt ? new Date(task.completedAt).toLocaleDateString('es-PE') : '',
      'Fecha de Creación': new Date(task.createdAt).toLocaleDateString('es-PE'),
    }));

    const csv = this.exportService.toCSV(data);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=tareas.csv');
    res.send('\uFEFF' + csv);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.tasksService.findOne(id, user.companyId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() updateTaskDto: UpdateTaskDto,
  ) {
    return this.tasksService.update(id, user.companyId, updateTaskDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.tasksService.remove(id, user.companyId);
  }

  private getStatusLabel(status: string): string {
    const labels: any = {
      pending: 'Pendiente',
      in_progress: 'En Progreso',
      completed: 'Completada',
    };
    return labels[status] || status;
  }

  private getPriorityLabel(priority: string): string {
    const labels: any = {
      low: 'Baja',
      medium: 'Media',
      high: 'Alta',
    };
    return labels[priority] || priority;
  }
}