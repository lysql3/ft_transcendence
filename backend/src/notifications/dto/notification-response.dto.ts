import { ApiProperty } from '@nestjs/swagger';
import { NotificationType } from '../../generated/prisma/enums.js';

export class NotificationResponseDto {
	@ApiProperty({ type: 'integer', example: 18 })
	id: number;

	@ApiProperty()
	userId: string;

	@ApiProperty({ enum: NotificationType })
	type: NotificationType;

	@ApiProperty({
		type: 'object',
		additionalProperties: true,
		description: 'Notification details depend on the notification type',
		example: { friendshipId: 7, fromUserId: 'user-123' },
	})
	payload: Record<string, unknown>;

	@ApiProperty({ type: Date, nullable: true, description: 'Read timestamp. Unread notifications have a null value.' })
	readAt: Date | null;

	@ApiProperty({ type: Date })
	createdAt: Date;
}

export class NotificationReadCountDto {
	@ApiProperty({ type: 'integer', minimum: 0, example: 1 })
	updated: number;
}
