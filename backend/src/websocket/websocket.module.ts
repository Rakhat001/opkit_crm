import { Module, Global } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TasksGateway } from './tasks.gateway';

@Global() // Делаем модуль глобальным, чтобы легко инжектировать шлюз в сервисы задач
@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'opkit_super_secret_jwt_key_2026',
    }),
  ],
  providers: [TasksGateway],
  exports: [TasksGateway],
})
export class WebSocketModule {}
