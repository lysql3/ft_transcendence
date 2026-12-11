import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';

@Injectable()
export class RoomTimerService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly realtime: RealtimeService,
	) {}

	@Cron(CronExpression.EVERY_SECOND)
	async finishExpired() {
		const expired = await this.prisma.room.updateManyAndReturn({
			where: { status: 'in_progress', endsAt: { lte: new Date() } },
			data: { status: 'finished' },
			select: { id: true },
		});
		for (const r of expired) {
			this.realtime.server?.to(`room:${r.id}`).emit('room:finished', { roomId: r.id, winnerId: null });
		}
	}
}
