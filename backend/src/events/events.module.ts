import { Module } from '@nestjs/common';
import { EventsGateway } from './events.gateway.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { createAuth } from '../auth.js';
import { ChatModule } from '../chat/chat.module.js';

@Module({
	imports: [PrismaModule, ChatModule],
	providers: [
		{
			provide: 'AUTH',
			inject: [PrismaService],
			useFactory: (prisma: PrismaService) => createAuth(prisma),
		},
		EventsGateway,
	],
	exports: [EventsGateway],
})
export class EventsModule {}
