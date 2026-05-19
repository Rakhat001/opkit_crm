import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class TasksGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const auth = client.handshake.auth as Record<string, unknown> | undefined;
      const query = client.handshake.query as Record<
        string,
        string | string[] | undefined
      >;
      const token = (auth?.token || query?.token) as string | undefined;

      if (!token || typeof token !== 'string') {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify<{ sub: string; email: string }>(
        token,
        {
          secret: process.env.JWT_SECRET || 'opkit_super_secret_jwt_key_2026',
        },
      );

      const userId = payload.sub;
      if (!userId) {
        client.disconnect();
        return;
      }

      const authSocket = client as AuthenticatedSocket;
      authSocket.userId = userId;

      await authSocket.join(`user_${userId}`);
      console.log(`Client connected: ${authSocket.id} joined user_${userId}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      console.log(`WS Connection failed authentication: ${errorMessage}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const authSocket = client as AuthenticatedSocket;
    const userId = authSocket.userId;
    console.log(`Client disconnected: ${authSocket.id} from user_${userId}`);
  }

  broadcastTaskUpdate(userId: string, eventName: string, data: unknown) {
    this.server.to(`user_${userId}`).emit(eventName, data);
  }
}
