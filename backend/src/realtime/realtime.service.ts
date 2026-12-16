import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';

export const userRoomPrefix = 'user:';

@Injectable()
export class RealtimeService {
	server: Server | null = null;

	isUserOnline(userId: string): boolean {
		return Boolean(this.server?.of('/').adapter.rooms.get(userRoomPrefix + userId)?.size);
	}

	emitToUser(userId: string, event: string, payload: unknown) {
		this.server?.to(userRoomPrefix + userId).emit(event, payload);
	}

	removeUserFromRoom(userId: string, roomId: number) {
		this.server?.in(userRoomPrefix + userId).socketsLeave(`room:${roomId}`);
	}
}
