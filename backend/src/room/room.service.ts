// src/room/room.service.ts
import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { CreateRoomDto } from './dto/create-room.dto.js';

type Tx = Prisma.TransactionClient;
const publicMemberSelect = {
	userId: true,
	joinedAt: true,
	user: {
		select: {
			id: true,
			username: true,
			image: true,
			profile: { select: { elo: true } },
		},
	},
} satisfies Prisma.RoomMemberSelect;

@Injectable()
export class RoomService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly realtime: RealtimeService,
	) {}

	private generateCode() {
		return randomBytes(12).toString('base64url');
	}

	private async lockUser(tx: Tx, userId: string) {
		await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`;
	}

	private async lockRoom(tx: Tx, roomId: number) {
		await tx.$queryRaw`SELECT id FROM "Room" WHERE id = ${roomId} FOR UPDATE`;
	}

	private async assertNoActiveRoom(tx: Tx, userId: string) {
		const active = await tx.room.findFirst({
			where: {
				status: { in: ['waiting', 'in_progress'] },
				OR: [{ creatorId: userId }, { members: { some: { userId } } }],
			},
			select: { id: true },
		});
		if (active) throw new ConflictException('You already have an active room');
	}

	private async resolveProblem(tx: Tx, problemId?: number) {
		if (problemId !== undefined) {
			const exists = await tx.problem.findUnique({
				where: { id: problemId },
				select: { id: true },
			});
			if (!exists) throw new NotFoundException(`Problem ${problemId} not found`);
			return problemId;
		}

		const count = await tx.problem.count();
		if (count === 0) throw new BadRequestException('No problem available');
		const [picked] = await tx.problem.findMany({
			select: { id: true },
			orderBy: { id: 'asc' },
			skip: Math.floor(Math.random() * count),
			take: 1,
		});
		return picked.id;
	}

	private emitToRoom(roomId: number, event: string, payload: unknown) {
		this.realtime.server?.to(`room:${roomId}`).emit(event, payload);
	}

	async create(userId: string, dto: CreateRoomDto) {
		return this.prisma.$transaction(async (tx) => {
			await this.lockUser(tx, userId);
			await this.assertNoActiveRoom(tx, userId);
			const problemId = await this.resolveProblem(tx, dto.problemId);

			return tx.room.create({
				data: {
					code: this.generateCode(),
					visibility: dto.visibility,
					problemId,
					creatorId: userId,
					maxPlayers: dto.maxPlayers ?? 8,
					durationSeconds: dto.durationSeconds ?? 900,
					members: { create: { userId } },
				},
				include: { members: true },
			});
		});
	}

	async join(userId: string, code: string) {
		const room = await this.prisma.$transaction(async (tx) => {
			await this.lockUser(tx, userId);
			await this.assertNoActiveRoom(tx, userId);

			const found = await tx.room.findUnique({ where: { code }, select: { id: true } });
			if (!found) throw new NotFoundException('Room not found');

			await this.lockRoom(tx, found.id);

			const current = await tx.room.findUnique({
				where: { id: found.id },
				include: { members: { select: { userId: true } } },
			});
			if (!current) throw new NotFoundException('Room not found');
			if (current.status !== 'waiting') throw new ConflictException('Room is no longer open');
			if (current.members.length >= current.maxPlayers) {
				throw new ConflictException('Room is full');
			}

			await tx.roomMember.create({ data: { roomId: current.id, userId } });

			return tx.room.findUniqueOrThrow({
				where: { id: current.id },
				include: { members: { select: publicMemberSelect, orderBy: { joinedAt: 'asc' } } }
			});
		});

		this.emitToRoom(room.id, 'room:member_joined', { roomId: room.id, userId });
		return room;
	}

	async start(userId: string, roomId: number) {
		const room = await this.prisma.$transaction(async (tx) => {
			await this.lockRoom(tx, roomId);

			const current = await tx.room.findUnique({
				where: { id: roomId },
				include: { members: { select: { userId: true } } },
			});
			if (!current) throw new NotFoundException('Room not found');
			if (current.creatorId !== userId) throw new ForbiddenException('Only the creator can start the room');
			if (current.status !== 'waiting') throw new ConflictException('Room already started');
			if (current.members.length < 2) {
				throw new BadRequestException('At least 2 players are needed to start');
			}

			const startedAt = new Date();
			const endsAt = new Date(startedAt.getTime() + current.durationSeconds * 1000);

			return tx.room.update({
				where: { id: roomId },
				data: { status: 'in_progress', startedAt, endsAt },
				include: { members: { select: publicMemberSelect, orderBy: { joinedAt: 'asc' } } }
			});
		});

		this.emitToRoom(room.id, 'room:started', {
			roomId: room.id,
			startedAt: room.startedAt,
			endsAt: room.endsAt,
		});
		return room;
	}

	async leave(userId: string, roomId: number) {
		await this.prisma.$transaction(async (tx) => {
			await this.lockRoom(tx, roomId);

			const current = await tx.room.findUnique({ where: { id: roomId } });
			if (!current) throw new NotFoundException('Room not found');
			if (current.creatorId === userId) {
				throw new BadRequestException('The creator must close the room instead');
			}
			if (current.status !== 'waiting') throw new ConflictException('Cannot leave a started room');

			const res = await tx.roomMember.deleteMany({ where: { roomId, userId } });
			if (res.count === 0) throw new NotFoundException('You are not in this room');
		});

		this.emitToRoom(roomId, 'room:member_left', { roomId, userId });
		this.realtime.removeUserFromRoom(userId, roomId);
		this.realtime.emitToUser(userId, 'room:you_left', { roomId });
		return { message: 'Left the room' };
	}

	async close(userId: string, roomId: number) {
		await this.prisma.$transaction(async (tx) => {
			await this.lockRoom(tx, roomId);

			const current = await tx.room.findUnique({ where: { id: roomId } });
			if (!current) throw new NotFoundException('Room not found');
			if (current.creatorId !== userId) throw new ForbiddenException('Only the creator can close the room');
			if (current.status !== 'waiting') {
				throw new ConflictException('Only a waiting room can be closed');
			}

			await tx.room.delete({ where: { id: roomId } });
		});

		this.emitToRoom(roomId, 'room:closed', { roomId });
		return { message: 'Room closed' };
	}

	async isMember(userId: string, roomId: number) {
		const member = await this.prisma.roomMember.findUnique({
			where: { roomId_userId: { roomId, userId } },
			select: { roomId: true },
		});
		return !!member;
	}

	async findOneByCode(code: string) {
	const room = await this.prisma.room.findUnique({
		where: { code },
		include: {
			members: { select: publicMemberSelect, orderBy: { joinedAt: 'asc' } },
			problem: { select: { id: true, title: true, slug: true, difficulty: true } },
		},
	});
	if (!room) throw new NotFoundException('Room not found');
	return room;
	}

	list() {
		return this.prisma.room.findMany({
			where: { visibility: 'public', status: 'waiting' },
			orderBy: { createdAt: 'desc' },
			take: 50,
			include: { _count: { select: { members: true } } },
		});
	}
}
