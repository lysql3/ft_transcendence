import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';

@Injectable()
export class RealtimeService {
	server: Server | null = null;

	emitToUser(userId: string, event: string, payload: unknown) {
		this.server?.to(`user:${userId}`).emit(event, payload);
	}
}
