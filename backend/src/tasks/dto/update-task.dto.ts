import { IsEnum, IsOptional, IsString } from 'class-validator';
import { TaskStatus } from '@prisma/client';

export class UpdateTaskDto {
  @IsOptional()
  @IsString({ message: 'Название должно быть строкой' })
  title?: string;

  @IsOptional()
  @IsString({ message: 'Описание должно быть строкой' })
  description?: string;

  @IsOptional()
  @IsEnum(TaskStatus, {
    message: 'Некорректный статус задачи. Допустимы: TODO, IN_PROGRESS, DONE',
  })
  status?: TaskStatus;
}
