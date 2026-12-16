import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { HealthModule } from './health/health.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PrismaService } from './prisma/prisma.service.js';
import { createAuth } from './auth.js';
import { UsersModule } from './users/users.module.js';
import { EventsModule } from './events/events.module.js';
import { LoggerModule } from 'nestjs-pino';
import { loggerConfig } from './logger.config.js';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { ProblemModule } from './problem/problem.module.js';
import { LanguageModule } from './language/language.module.js';
import { JudgeModule } from './judge/judge.module.js';
import { AnalyticsModule } from './analytics/analytics.module.js';
import { SubmissionModule } from './submission/submission.module.js';
import { RunModule } from './run/run.module.js';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { UserThrottlerGuard } from './common/user-throttler.guard.js';
import { BrowserOriginGuard } from './common/browser-origin.guard.js';
import { FriendsModule } from './friends/friends.module.js';
import { ChatModule } from './chat/chat.module.js';
import { RealtimeModule } from './realtime/realtime.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { RoomModule } from './room/room.module.js';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
	imports: [
		ScheduleModule.forRoot(),
		ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
		HealthModule,
		PrismaModule,
		UsersModule,
		EventsModule,
		LoggerModule.forRoot(loggerConfig),
		AuthModule.forRootAsync({
			imports: [PrismaModule],
			inject: [PrismaService],
			useFactory: (prisma: PrismaService) => ({ auth: createAuth(prisma) }),
		}),
			NotificationsModule,
			RealtimeModule,
			ChatModule,
			FriendsModule,
			RoomModule,
			ProblemModule,
			LanguageModule,
			JudgeModule,
			AnalyticsModule,
			SubmissionModule,
			RunModule,
	],
	controllers: [AppController],
	providers: [
		AppService,
		{ provide: APP_GUARD, useClass: BrowserOriginGuard },
		{ provide: APP_GUARD, useClass: UserThrottlerGuard },
	],
})
export class AppModule {}
