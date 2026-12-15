import { Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import {
	ApiBadRequestResponse,
	ApiCookieAuth,
	ApiCreatedResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
	ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { NotificationsService } from './notifications.service.js';
import { NotificationReadCountDto, NotificationResponseDto } from './dto/notification-response.dto.js';

@ApiTags('Notifications')
@ApiCookieAuth('better-auth.session_token')
@ApiUnauthorizedResponse({ description: 'Sign-in required' })
@Controller('notifications')
export class NotificationsController {
	constructor(private readonly notifications: NotificationsService) {}

	@ApiOperation({ summary: 'My notifications, newest first (max 50)' })
	@ApiQuery({
		name: 'unread',
		required: false,
		schema: { type: 'boolean', default: false },
		description: 'Pass true to return only unread notifications',
	})
	@ApiOkResponse({ type: [NotificationResponseDto] })
	@Get()
	list(@Session() session: UserSession, @Query('unread') unread?: string) {
		return this.notifications.list(session.user.id, unread === 'true');
	}

	@ApiOperation({ summary: 'Mark one notification as read' })
	@ApiParam({ name: 'id', schema: { type: 'integer' }, description: 'Notification ID' })
	@ApiOkResponse({
		description: 'Returns one if the notification was marked read and zero if it was already read or unavailable to this account',
		type: NotificationReadCountDto,
	})
	@ApiBadRequestResponse({ description: 'Notification ID must be an integer' })
	@Patch(':id/read')
	markRead(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
		return this.notifications.markRead(session.user.id, id);
	}

	@ApiOperation({ summary: 'Mark all my notifications as read' })
	@ApiCreatedResponse({ description: 'Number of notifications marked read', type: NotificationReadCountDto })
	@Post('read-all')
	markAllRead(@Session() session: UserSession) {
		return this.notifications.markAllRead(session.user.id);
	}
}
