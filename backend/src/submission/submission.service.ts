import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Injectable,
	Logger,
	NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProblemService } from '../problem/problem.service.js';
import { JudgeService, JudgeStatus } from '../judge/judge.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { RoomService } from '../room/room.service.js';
import { CreateSubmissionDto } from './dto/create-submission.dto.js';
import { JUDGE_LANGUAGE_IDS } from '../judge/judge-languages.js';

@Injectable()
export class SubmissionService {
	private readonly logger = new Logger(SubmissionService.name);

	constructor(
		private readonly prisma: PrismaService,
		private readonly problems: ProblemService,
		private readonly judge: JudgeService,
		private readonly realtime: RealtimeService,
		private readonly rooms: RoomService,
	) {}

	async create(userId: string, dto: CreateSubmissionDto) {
		const judgeLanguageId = await this.resolveJudgeLanguage(dto.languageId);
		await this.ensureProblemExists(dto.problemId);

		if (dto.roomId !== undefined) {
			await this.assertCanSubmitToRoom(userId, dto.roomId, dto.problemId);
		}

		const submission = await this.prisma.submission.create({
			data: {
				userId,
				problemId: dto.problemId,
				languageId: dto.languageId,
				codeContent: dto.code,
				status: 'pending',
				roomId: dto.roomId ?? null,
			},
		});

		void this.judgeInBackground(
			submission.id,
			userId,
			dto.code,
			judgeLanguageId,
			dto.problemId,
			dto.roomId ?? null,
		);

		return submission;
	}

	async findOne(id: number, userId: string) {
		const submission = await this.prisma.submission.findFirst({ where: { id, userId } });
		if (!submission) throw new NotFoundException(`Submission ${id} not found`);
		return submission;
	}

	findMine(userId: string, problemId?: number) {
		return this.prisma.submission.findMany({
			where: { userId, ...(problemId ? { problemId } : {}) },
			orderBy: { createdAt: 'desc' },
		});
	}

	// Vérifie tout côté serveur : appartenance, statut et temps réel de la room
	private async assertCanSubmitToRoom(userId: string, roomId: number, problemId: number) {
		const room = await this.prisma.room.findUnique({ where: { id: roomId } });
		if (!room) throw new NotFoundException('Room not found');
		if (room.status !== 'in_progress') throw new ConflictException('Room is not in progress');
		if (room.endsAt && room.endsAt.getTime() <= Date.now()) {
			throw new ConflictException('The timer has expired');
		}
		if (room.problemId !== problemId) {
			throw new BadRequestException('This submission does not match the room problem');
		}
		if (!(await this.rooms.isMember(userId, roomId))) {
			throw new ForbiddenException('Not a member of this room');
		}
	}

	private async judgeInBackground(
		submissionId: number,
		userId: string,
		code: string,
		judgeLanguageId: number,
		problemId: number,
		roomId: number | null,
	) {
		let final: JudgeStatus = 'accepted';
		let verdictDetail: string | null = null;

		try {
			const tests = await this.problems.loadAllTestCases(problemId);

			for (const [index, tc] of tests.entries()) {
				const testNumber = `${index + 1}/${tests.length}`;
				const r = await this.judge.execute({
					sourceCode: code,
					languageId: judgeLanguageId,
					stdin: tc.input,
					expectedOutput: tc.expectedOutput,
				});

				if (r.status !== 'accepted') {
					final = r.status;
					verdictDetail = this.buildRuntimeDetail(r, tc.isHidden);
					this.logger.warn(
						`Submission ${submissionId} test ${testNumber} -> ${r.judgeDescription} ` +
							`(judge ${r.judgeStatusId}, time ${r.time}, mem ${r.memory})\n` +
							`stderr: ${this.trunc(r.stderr)}\n` +
							`compile: ${this.trunc(r.compileOutput)}`,
					);
					break;
				}

				if (!this.judge.matches(r.stdout, tc.expectedOutput)) {
					final = 'wrong_answer';
					verdictDetail = tc.isHidden ? 'Wrong answer' : `Wrong answer on test ${index + 1}`;
					this.logger.warn(
						`Submission ${submissionId} test ${testNumber} -> wrong answer\n` +
							`expected: ${this.trunc(tc.expectedOutput)}\n` +
							`actual:   ${this.trunc(r.stdout)}`,
					);
					break;
				}
			}

			this.logger.log(`Submission ${submissionId} finished: ${final}`);
		} catch (e) {
			this.logger.error(`Judging submission ${submissionId} failed`, (e as Error).stack);
			final = 'internal_error';
			verdictDetail = 'Internal error, please try again';
		}

		// --------- Old ---------
		// await this.prisma.submission.update({
		// 	where: { id: submissionId },
		// 	data: { status: final, verdictDetail },
		// });

		// this.notify(userId, { id: submissionId, status: final, verdictDetail });

		// --------- New ---------
		try {
			await this.prisma.$transaction(
				async (tx) => {
					const previousSolve = await tx.submission.findFirst({
						where: { userId, problemId, status: 'accepted' },
						select: { id: true },
					});

					await tx.submission.update({
						where: { id: submissionId },
						data: { status: final, verdictDetail },
					});

					if (!previousSolve && final === 'accepted') {
						await tx.userProfile.upsert({
							where: { userId },
							update: { xp: { increment: 100 } },
							create: { userId, xp: 100 },
						});
					}
				},
				{ isolationLevel: 'Serializable' },
			);
		} catch (e) {
			this.logger.error(`Saving submission ${submissionId} failed`, (e as Error).stack);
			final = 'internal_error';
			verdictDetail = 'Internal error, please try again';

			await this.prisma.submission.update({
				where: { id: submissionId },
				data: { status: final, verdictDetail },
			});
		}

		this.notify(userId, { id: submissionId, status: final, verdictDetail });
		// --------- Done ---------

		if (final === 'accepted' && roomId !== null) {
			await this.finishRoomWithWinner(roomId, userId);
		}
	}

	private async finishRoomWithWinner(roomId: number, userId: string) {
		const won = await this.prisma.room.updateMany({
			where: { id: roomId, status: 'in_progress', winnerId: null },
			data: { status: 'finished', winnerId: userId },
		});
		if (won.count === 1) {
			this.realtime.server
				?.to(`room:${roomId}`)
				.emit('room:finished', { roomId, winnerId: userId });
		}
	}

	private buildRuntimeDetail(
		r: { judgeDescription: string; stderr: string | null; compileOutput: string | null },
		isHidden: boolean,
	): string {
		if (isHidden) return r.judgeDescription;

		const output = (r.compileOutput || r.stderr || '').trim();
		if (!output) return r.judgeDescription;

		return `${r.judgeDescription}\n${this.trunc(output, 1000)}`;
	}

	private trunc(value: string | null | undefined, max = 500): string {
		if (!value) return '-';
		return value.length > max ? `${value.slice(0, max)}…` : value;
	}

	private notify(
		userId: string,
		payload: { id: number; status: string; verdictDetail: string | null },
	) {
		this.realtime.emitToUser(userId, 'submission:updated', payload);
	}

	private async resolveJudgeLanguage(languageId: number): Promise<number> {
		const language = await this.prisma.language.findUnique({ where: { id: languageId } });
		if (!language) throw new BadRequestException(`Language ${languageId} not found`);

		const judgeId = JUDGE_LANGUAGE_IDS[language.name];
		if (!judgeId) throw new BadRequestException(`Language "${language.name}" is not supported`);
		return judgeId;
	}

	private async ensureProblemExists(problemId: number) {
		const exists = await this.prisma.problem.findUnique({ where: { id: problemId } });
		if (!exists) throw new NotFoundException(`Problem ${problemId} not found`);
	}
}
