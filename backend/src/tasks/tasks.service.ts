import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksGateway } from '../websocket/tasks.gateway';
import { RedisService } from './redis.service';
import { TaskStatus } from '@prisma/client';

interface DbStatItem {
  status: TaskStatus;
  _count: {
    id: number;
  };
}

@Injectable()
export class TasksService {
  constructor(
    private prisma: PrismaService,
    private gateway: TasksGateway,
    private redis: RedisService,
  ) {}

  private getStatsCacheKey(userId: string): string {
    return `user:${userId}:task-stats`;
  }

  async create(createTaskDto: CreateTaskDto, userId: string) {
    const task = await this.prisma.task.create({
      data: {
        ...createTaskDto,
        userId,
      },
    });

    await this.redis.del(this.getStatsCacheKey(userId));

    this.gateway.broadcastTaskUpdate(userId, 'taskCreated', task);

    return task;
  }

  async findAll(userId: string) {
    return await this.prisma.task.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(id: string, updateTaskDto: UpdateTaskDto, userId: string) {
    const existingTask = await this.prisma.task.findFirst({
      where: { id, userId },
    });

    if (!existingTask) {
      throw new NotFoundException('Задача не найдена');
    }

    const updatedTask = await this.prisma.task.update({
      where: { id },
      data: updateTaskDto,
    });

    await this.redis.del(this.getStatsCacheKey(userId));

    this.gateway.broadcastTaskUpdate(userId, 'taskUpdated', {
      id: updatedTask.id,
      title: updatedTask.title,
      description: updatedTask.description,
      status: updatedTask.status,
      updatedAt: updatedTask.updatedAt,
      timestamp: new Date().toISOString(),
    });

    return updatedTask;
  }

  async remove(id: string, userId: string) {
    const existingTask = await this.prisma.task.findFirst({
      where: { id, userId },
    });

    if (!existingTask) {
      throw new NotFoundException('Задача не найдена');
    }

    await this.prisma.task.delete({
      where: { id },
    });

    await this.redis.del(this.getStatsCacheKey(userId));

    this.gateway.broadcastTaskUpdate(userId, 'taskDeleted', {
      id,
      timestamp: new Date().toISOString(),
    });

    return { message: 'Задача успешно удалена' };
  }

  async getStats(userId: string) {
    const cacheKey = this.getStatsCacheKey(userId);

    const cachedStats = await this.redis.get(cacheKey);
    if (cachedStats) {
      console.log('Retrieving task statistics from Redis cache');
      return JSON.parse(cachedStats) as Record<string, number>;
    }

    console.log('Calculating task statistics from Database');
    const stats = (await this.prisma.task.groupBy({
      by: ['status'],
      where: { userId },
      _count: {
        id: true,
      },
    })) as unknown as DbStatItem[];

    const result = {
      [TaskStatus.TODO]: 0,
      [TaskStatus.IN_PROGRESS]: 0,
      [TaskStatus.DONE]: 0,
    };

    stats.forEach((item) => {
      result[item.status] = item._count.id;
    });

    await this.redis.set(cacheKey, JSON.stringify(result), 10);

    return result;
  }
}
