import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	ParseIntPipe,
	Post,
} from '@nestjs/common';
import {
	ApiBadRequestResponse,
	ApiBody,
	ApiConflictResponse,
	ApiCookieAuth,
	ApiCreatedResponse,
	ApiForbiddenResponse,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiTags,
	ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { RoomService } from './room.service.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { InviteToRoomDto } from './dto/invite-to-room.dto.js';
import { JoinRoomDto } from './dto/join-room.dto.js';
import {
	CreatedRoomDto,
	JoinedRoomDto,
	RoomDetailsDto,
	RoomInvitationDto,
	RoomLeaveResultDto,
	RoomListItemDto,
	RoomResponseDto,
} from './dto/room-response.dto.js';

@ApiTags('Rooms')
@ApiCookieAuth('better-auth.session_token')
@ApiUnauthorizedResponse({ description: 'Sign-in required' })
@Controller('room')
export class RoomController {
	constructor(private readonly rooms: RoomService) {}

	@ApiOperation({ summary: 'Create a room. You become its creator and first member.' })
	@ApiBody({ type: CreateRoomDto })
	@ApiCreatedResponse({ type: CreatedRoomDto })
	@ApiBadRequestResponse({ description: 'Invalid room settings or no challenges to choose from' })
	@ApiNotFoundResponse({ description: 'Selected challenge not found' })
	@ApiConflictResponse({ description: 'You already have an active room' })
	@Post()
	create(@Session() session: UserSession, @Body() dto: CreateRoomDto) {
		return this.rooms.create(session.user.id, dto);
	}

	@ApiOperation({ summary: 'Join a waiting room with its code' })
	@ApiBody({ type: JoinRoomDto })
	@ApiCreatedResponse({ type: JoinedRoomDto })
	@ApiBadRequestResponse({ description: 'Invalid room code' })
	@ApiNotFoundResponse({ description: 'No room with this code' })
	@ApiConflictResponse({ description: 'Room full, already started, or you already have an active room' })
	@Post('join')
	join(@Session() session: UserSession, @Body() dto: JoinRoomDto) {
		return this.rooms.join(session.user.id, dto.code);
	}

	@ApiOperation({ summary: 'Invite a friend to a waiting room you have joined' })
	@ApiParam({ name: 'id', type: Number })
	@ApiBody({ type: InviteToRoomDto })
	@ApiCreatedResponse({ type: RoomInvitationDto })
	@ApiBadRequestResponse({ description: 'Invalid room ID or friend ID' })
	@ApiForbiddenResponse({ description: 'You are not a room member or the recipient is not your friend' })
	@ApiNotFoundResponse({ description: 'Room not found' })
	@ApiConflictResponse({ description: 'Room is not waiting' })
	@Post(':id/invite')
	invite(
		@Session() session: UserSession,
		@Param('id', ParseIntPipe) id: number,
		@Body() dto: InviteToRoomDto,
	) {
		return this.rooms.invite(session.user.id, id, dto.friendId);
	}

	@ApiOperation({ summary: 'Accept a room invitation you received and join the room' })
	@ApiParam({ name: 'inviteId', type: Number })
	@ApiOkResponse({ type: JoinedRoomDto })
	@ApiBadRequestResponse({ description: 'Invalid invitation ID' })
	@ApiNotFoundResponse({ description: 'Invitation or room not found' })
	@ApiConflictResponse({ description: 'Invitation already handled, room unavailable, or you already have an active room' })
	@Post('invites/:inviteId/accept')
	@HttpCode(HttpStatus.OK)
	acceptInvite(@Session() session: UserSession, @Param('inviteId', ParseIntPipe) inviteId: number) {
		return this.rooms.acceptInvite(session.user.id, inviteId);
	}

	@ApiOperation({ summary: 'List public rooms waiting for players' })
	@ApiOkResponse({ type: [RoomListItemDto], description: 'Up to 50 public waiting rooms' })
	@Get()
	list() {
		return this.rooms.list();
	}

	@ApiOperation({ summary: 'Get your waiting room or active match' })
	@ApiOkResponse({
		type: RoomDetailsDto,
		description: 'Your active room, with an empty body when you have none',
	})
	@Get('active')
	active(@Session() session: UserSession) {
		return this.rooms.findActiveForUser(session.user.id);
	}

	@ApiOperation({ summary: 'Look up a public room or a private room you have joined by code' })
	@ApiParam({ name: 'code', example: 'aZ3kP9xQ2mLr7sTb' })
	@ApiOkResponse({ type: RoomDetailsDto })
	@ApiNotFoundResponse({ description: 'Room unavailable for this account' })
	@Get(':code')
	findOne(@Session() session: UserSession, @Param('code') code: string) {
		return this.rooms.findOneByCode(session.user.id, code);
	}

	@ApiOperation({ summary: 'Start the room (creator only, at least 2 members)' })
	@ApiParam({ name: 'id', type: Number })
	@ApiCreatedResponse({ type: JoinedRoomDto, description: 'The room in progress' })
	@ApiBadRequestResponse({ description: 'Invalid room ID or fewer than two players' })
	@ApiForbiddenResponse({ description: 'Only the creator can start the room' })
	@ApiNotFoundResponse({ description: 'Room not found' })
	@ApiConflictResponse({ description: 'Room already started' })
	@Post(':id/start')
	start(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
		return this.rooms.start(session.user.id, id);
	}

	@ApiOperation({ summary: 'End the match for everyone (creator only)' })
	@ApiParam({ name: 'id', type: Number })
	@ApiCreatedResponse({ type: RoomResponseDto, description: 'The finished room' })
	@ApiBadRequestResponse({ description: 'Invalid room ID' })
	@ApiForbiddenResponse({ description: 'Only the creator can end the room' })
	@ApiNotFoundResponse({ description: 'Room not found' })
	@ApiConflictResponse({ description: 'Room is not in progress' })
	@Post(':id/end')
	end(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
		return this.rooms.end(session.user.id, id);
	}

	@ApiOperation({ summary: 'Leave a waiting room or forfeit an active match as a guest' })
	@ApiParam({ name: 'id', type: Number })
	@ApiCreatedResponse({ type: RoomLeaveResultDto })
	@ApiBadRequestResponse({ description: 'Invalid room ID or the creator attempted to leave' })
	@ApiNotFoundResponse({ description: 'Room or room membership not found' })
	@ApiConflictResponse({ description: 'Room has already finished' })
	@Post(':id/leave')
	leave(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
		return this.rooms.leave(session.user.id, id);
	}

	@ApiOperation({ summary: 'Close a waiting room (creator only)' })
	@ApiParam({ name: 'id', type: Number })
	@ApiOkResponse({
		description: 'Room closed',
		schema: {
			type: 'object',
			required: ['message'],
			properties: { message: { type: 'string', example: 'Room closed' } },
		},
	})
	@ApiBadRequestResponse({ description: 'Invalid room ID' })
	@ApiForbiddenResponse({ description: 'Only the creator can close the room' })
	@ApiNotFoundResponse({ description: 'Room not found' })
	@ApiConflictResponse({ description: 'Only a waiting room can be closed' })
	@Delete(':id')
	close(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
		return this.rooms.close(session.user.id, id);
	}
}
