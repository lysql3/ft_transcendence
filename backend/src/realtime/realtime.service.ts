import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';

@Injectable()
export class RealtimeService {
	server: Server | null = null;

	emitToUser(userId: string, event: string, payload: unknown) {
		this.server?.to(`user:${userId}`).emit(event, payload);
	}

	removeUserFromRoom(userId: string, roomId: number) {
		this.server?.in(`user:${userId}`).socketsLeave(`room:${roomId}`);
	}
}
