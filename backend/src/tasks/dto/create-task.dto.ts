import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTaskDto {
  @IsNotEmpty({ message: 'Название задачи не может быть пустым' })
  @IsString({ message: 'Название должно быть строкой' })
  title: string;

  @IsOptional()
  @IsString({ message: 'Описание должно быть строкой' })
  description?: string;
}
