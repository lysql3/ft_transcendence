import {
	WebSocketGateway,
	WebSocketServer,
	SubscribeMessage,
	MessageBody,
	ConnectedSocket,
	OnGatewayInit,
	OnGatewayConnection,
	OnGatewayDisconnect,
	WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { HttpException, Inject, Logger, ValidationPipe } from '@nestjs/common';
import { fromNodeHeaders } from 'better-auth/node';
import type { createAuth } from '../auth.js';
import { ChatService } from '../chat/chat.service.js';
import { SendMessageDto } from '../chat/dto/send-message.dto.js';
import { FriendsService } from '../friends/friends.service.js';
import { RealtimeService, userRoomPrefix } from '../realtime/realtime.service.js';
import { RoomService } from '../room/room.service.js';

type Auth = ReturnType<typeof createAuth>;

interface SocketData {
	userId?: string;
}

const frontendOrigin = process.env.FRONTEND_URL ?? 'http://localhost:5173';

@WebSocketGateway({
	cors: { origin: frontendOrigin, credentials: true },
	allowRequest: (request, callback) => {
		const origin = request.headers.origin;
		callback(null, origin === undefined || origin === frontendOrigin);
	},
})
export class EventsGateway
	implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
	@WebSocketServer()
	server: Server;

	private readonly logger = new Logger(EventsGateway.name);

	constructor(
		@Inject('AUTH') private readonly auth: Auth,
		private readonly chat: ChatService,
		private readonly realtime: RealtimeService,
		private readonly rooms: RoomService,
		private readonly friends: FriendsService,
	) {}

	afterInit(server: Server) {
		this.realtime.server = server;
		const adapter = server.of('/').adapter;
		const onRoomChange = (room: string) => {
			if (!room.startsWith(userRoomPrefix)) return;
			const userId = room.slice(userRoomPrefix.length);
			void this.publishPresence(userId).catch((error: unknown) => {
				this.logger.error('Failed to publish friend presence', error);
			});
		};
		adapter.on('create-room', onRoomChange);
		adapter.on('delete-room', onRoomChange);
		this.logger.log('EventsGateway initialized');
	}

	private async publishPresence(userId: string) {
		const friendIds = await this.friends.listAcceptedFriendIds(userId);
		// Read after the database query so a quick reconnect cannot publish stale state.
		const online = this.realtime.isUserOnline(userId);
		for (const friendId of friendIds) {
			this.realtime.emitToUser(friendId, 'friend:presence', { userId, online });
		}
	}

	async handleConnection(client: Socket) {
		const session = await this.auth.api.getSession({
			headers: fromNodeHeaders(client.handshake.headers),
		});

		if (client.disconnected) return;
		if (!session) {
			this.logger.warn(`Unauthenticated client refused: ${client.id}`);
			client.disconnect();
			return;
		}

		(client.data as SocketData).userId = session.user.id;

		await client.join(userRoomPrefix + session.user.id);
		this.logger.log(`Client ${client.id} joined user:${session.user.id}`);
	}

	handleDisconnect(client: Socket) {
		this.logger.log(`Client disconnected: ${client.id}`);
	}

	@SubscribeMessage('ping')
	handlePing(@ConnectedSocket() client: Socket, @MessageBody() data?: unknown) {
		const timestamp = new Date().toISOString();
		this.logger.log(`Received ping from ${client.id}`);
		return {
			event: 'pong',
			data: { timestamp, clientData: data },
		};
	}

	@SubscribeMessage('chat:send')
	async handleChatSend(
		@ConnectedSocket() client: Socket,
		@MessageBody(new ValidationPipe({ transform: true })) data: SendMessageDto,
	) {
		const userId = (client.data as SocketData).userId;
		if (!userId) throw new WsException('Not authenticated');

		try {
			const { message, recipientId } = await this.chat.send(
				userId,
				data.conversationId,
				data.content,
			);

			this.server.to(`user:${recipientId}`).emit('chat:message', message);
			return { ok: true, message };
		} catch (e) {
			if (e instanceof HttpException) throw new WsException(e.message);

			this.logger.error(`chat:send failed: ${(e as Error).message}`, (e as Error).stack);
			throw new WsException('Internal server error');
		}
	}

	@SubscribeMessage('room:subscribe')
	async handleRoomSubscribe(
		@ConnectedSocket() client: Socket,
		@MessageBody() data: { roomId: number },
	) {
		const userId = (client.data as SocketData).userId;
		if (!userId) throw new WsException('Not authenticated');
		if (!Number.isInteger(data?.roomId)) throw new WsException('Invalid roomId');

		const isMember = await this.rooms.isMember(userId, data.roomId);
		if (!isMember) throw new WsException('Not a member of this room');

		await client.join(`room:${data.roomId}`);
		return { ok: true };
	}

	@SubscribeMessage('room:unsubscribe')
	async handleRoomUnsubscribe(
		@ConnectedSocket() client: Socket,
		@MessageBody() data: { roomId: number },
	) {
		if (!Number.isInteger(data?.roomId)) throw new WsException('Invalid roomId');
		await client.leave(`room:${data.roomId}`);
		return { ok: true };
	}
}
