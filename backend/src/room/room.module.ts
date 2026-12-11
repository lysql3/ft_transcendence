import { Module } from '@nestjs/common';
import { RoomController } from './room.controller.js';
import { RoomService } from './room.service.js';
import { RoomTimerService } from './room-timer.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { FriendsModule } from '../friends/friends.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';

@Module({
	imports: [PrismaModule, FriendsModule, NotificationsModule],
	controllers: [RoomController],
	providers: [RoomService, RoomTimerService],
	exports: [RoomService],
})
export class RoomModule {}
