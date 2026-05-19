import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { RedisService } from './redis.service';

@Module({
  providers: [TasksService, RedisService],
  controllers: [TasksController],
})
export class TasksModule {}
