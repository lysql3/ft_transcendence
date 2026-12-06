import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { NotificationType } from '../generated/prisma/client.js';

@Injectable()
export class NotificationsService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly realtime: RealtimeService,
	) {}

	async notify(userId: string, type: NotificationType, payload: Record<string, unknown> = {}) {
		const notification = await this.prisma.notification.create({
			data: { userId, type, payload: payload as any },
		});
		this.realtime.emitToUser(userId, 'notification:new', notification);
		return notification;
	}

	list(userId: string, unreadOnly = false) {
		return this.prisma.notification.findMany({
			where: { userId, ...(unreadOnly ? { readAt: null } : {}) },
			orderBy: { createdAt: 'desc' },
			take: 50,
		});
	}

	async markRead(userId: string, id: number) {
		const res = await this.prisma.notification.updateMany({
			where: { id, userId, readAt: null },
			data: { readAt: new Date() },
		});
		return { updated: res.count };
	}

	async markAllRead(userId: string) {
		const res = await this.prisma.notification.updateMany({
			where: { userId, readAt: null },
			data: { readAt: new Date() },
		});
		return { updated: res.count };
	}
}
