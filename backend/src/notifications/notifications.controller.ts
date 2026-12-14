import { Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { NotificationsService } from './notifications.service.js';

@ApiTags('Notifications')
@ApiCookieAuth('better-auth.session_token')
@Controller('notifications')
export class NotificationsController {
	constructor(private readonly notifications: NotificationsService) {}

	@ApiOperation({ summary: 'My notifications, newest first (max 50)' })
	@ApiQuery({ name: 'unread', required: false, type: Boolean })
	@ApiOkResponse({ description: 'List of notifications' })
	@Get()
	list(@Session() session: UserSession, @Query('unread') unread?: string) {
		return this.notifications.list(session.user.id, unread === 'true');
	}

	@ApiOperation({ summary: 'Mark one notification as read' })
	@ApiOkResponse({ description: '{ updated: 0 | 1 }' })
	@Patch(':id/read')
	markRead(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
		return this.notifications.markRead(session.user.id, id);
	}

	@ApiOperation({ summary: 'Mark all my notifications as read' })
	@ApiOkResponse({ description: '{ updated: number }' })
	@Post('read-all')
	markAllRead(@Session() session: UserSession) {
		return this.notifications.markAllRead(session.user.id);
	}
}
