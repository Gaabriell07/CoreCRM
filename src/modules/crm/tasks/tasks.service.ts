import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private taskRepo: Repository<Task>,
  ) {}

  async create(
    companyId: string,
    userId: string,
    createTaskDto: CreateTaskDto,
  ): Promise<Task> {
    const task = this.taskRepo.create({
      ...createTaskDto,
      companyId,
      createdBy: userId,
    });

    return await this.taskRepo.save(task);
  }

  async findAll(companyId: string, filters?: any): Promise<Task[]> {
    const query = this.taskRepo
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.customer', 'customer')
      .leftJoinAndSelect('task.deal', 'deal')
      .leftJoinAndSelect('task.assignedUser', 'assignedUser')
      .where('task.companyId = :companyId', { companyId })
      .orderBy('task.dueDate', 'ASC', 'NULLS LAST')
      .addOrderBy('task.createdAt', 'DESC');

    if (filters?.status) {
      query.andWhere('task.status = :status', { status: filters.status });
    }

    if (filters?.priority) {
      query.andWhere('task.priority = :priority', { priority: filters.priority });
    }

    if (filters?.assignedTo) {
      query.andWhere('task.assignedTo = :assignedTo', { assignedTo: filters.assignedTo });
    }

    if (filters?.customerId) {
      query.andWhere('task.customerId = :customerId', { customerId: filters.customerId });
    }

    if (filters?.dealId) {
      query.andWhere('task.dealId = :dealId', { dealId: filters.dealId });
    }

    return await query.getMany();
  }

  async findOne(id: string, companyId: string): Promise<Task> {
    const task = await this.taskRepo.findOne({
      where: { id, companyId },
      relations: ['customer', 'deal', 'assignedUser', 'creator'],
    });

    if (!task) {
      throw new NotFoundException('Tarea no encontrada');
    }

    return task;
  }

  async update(
    id: string,
    companyId: string,
    updateTaskDto: UpdateTaskDto,
  ): Promise<Task> {
    const task = await this.findOne(id, companyId);

    if (updateTaskDto.status === 'completed' && !task.completedAt) {
      task.completedAt = new Date();
    }

    if (updateTaskDto.status !== 'completed' && task.completedAt) {
      task.completedAt = null;
    }

    Object.assign(task, updateTaskDto);
    return await this.taskRepo.save(task);
  }

  async remove(id: string, companyId: string): Promise<void> {
    const task = await this.findOne(id, companyId);
    await this.taskRepo.remove(task);
  }

  async getStats(companyId: string) {
    const total = await this.taskRepo.count({ where: { companyId } });

    const pending = await this.taskRepo.count({
      where: { companyId, status: 'pending' },
    });

    const inProgress = await this.taskRepo.count({
      where: { companyId, status: 'in_progress' },
    });

    const completed = await this.taskRepo.count({
      where: { companyId, status: 'completed' },
    });

    const overdue = await this.taskRepo
      .createQueryBuilder('task')
      .where('task.companyId = :companyId', { companyId })
      .andWhere('task.status != :status', { status: 'completed' })
      .andWhere('task.dueDate < :now', { now: new Date() })
      .getCount();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dueToday = await this.taskRepo
      .createQueryBuilder('task')
      .where('task.companyId = :companyId', { companyId })
      .andWhere('task.status != :status', { status: 'completed' })
      .andWhere('task.dueDate >= :today', { today })
      .andWhere('task.dueDate < :tomorrow', { tomorrow })
      .getCount();

    return {
      total,
      pending,
      inProgress,
      completed,
      overdue,
      dueToday,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }
}