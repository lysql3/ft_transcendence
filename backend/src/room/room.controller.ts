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
} from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { RoomService } from './room.service.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { InviteToRoomDto } from './dto/invite-to-room.dto.js';
import { JoinRoomDto } from './dto/join-room.dto.js';

@ApiTags('Rooms')
@ApiCookieAuth('better-auth.session_token')
@Controller('room')
export class RoomController {
	constructor(private readonly rooms: RoomService) {}

	@ApiOperation({ summary: 'Create a room. You become its creator and first member.' })
	@ApiBody({ type: CreateRoomDto })
	@ApiCreatedResponse({ description: 'The room, with its members' })
	@ApiConflictResponse({ description: 'You already have an active room' })
	@Post()
	create(@Session() session: UserSession, @Body() dto: CreateRoomDto) {
		return this.rooms.create(session.user.id, dto);
	}

	@ApiOperation({ summary: 'Join a waiting room with its code' })
	@ApiBody({ type: JoinRoomDto })
	@ApiOkResponse({ description: 'The room, with its members' })
	@ApiNotFoundResponse({ description: 'No room with this code' })
	@ApiConflictResponse({ description: 'Room full, already started, or you already have an active room' })
	@Post('join')
	join(@Session() session: UserSession, @Body() dto: JoinRoomDto) {
		return this.rooms.join(session.user.id, dto.code);
	}

	@ApiOperation({ summary: 'Invite a friend to a waiting room you have joined' })
	@ApiParam({ name: 'id', type: Number })
	@ApiBody({ type: InviteToRoomDto })
	@ApiCreatedResponse({ description: 'The invitation sent to the friend' })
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
	@ApiOkResponse({ description: 'The joined room, with its members' })
	@ApiNotFoundResponse({ description: 'Invitation or room not found' })
	@ApiConflictResponse({ description: 'Invitation already handled, room unavailable, or you already have an active room' })
	@Post('invites/:inviteId/accept')
	@HttpCode(HttpStatus.OK)
	acceptInvite(@Session() session: UserSession, @Param('inviteId', ParseIntPipe) inviteId: number) {
		return this.rooms.acceptInvite(session.user.id, inviteId);
	}

	@ApiOperation({ summary: 'List public rooms waiting for players' })
	@ApiOkResponse({ description: 'Array of public waiting rooms (max 50)' })
	@Get()
	list() {
		return this.rooms.list();
	}

	@ApiOperation({ summary: 'My active room (waiting or in progress), or null' })
	@ApiOkResponse({ description: 'The room, or null' })
	@Get('active')
	active(@Session() session: UserSession) {
		return this.rooms.findActiveForUser(session.user.id);
	}

	@ApiOperation({ summary: 'Get a public room or a private room you joined by its code' })
	@ApiParam({ name: 'code', example: 'aZ3kP9xQ2mLr7sTb' })
	@ApiOkResponse({ description: 'The room' })
	@ApiNotFoundResponse({ description: 'Room not found' })
	@Get(':code')
	findOne(@Session() session: UserSession, @Param('code') code: string) {
		return this.rooms.findOneByCode(session.user.id, code);
	}


	@ApiOperation({ summary: 'Start the room (creator only, at least 2 members)' })
	@ApiParam({ name: 'id', type: Number })
	@ApiOkResponse({ description: 'The room, now in_progress with startedAt and endsAt' })
	@ApiForbiddenResponse({ description: 'Only the creator can start the room' })
	@ApiConflictResponse({ description: 'Room already started' })
	@Post(':id/start')
	start(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
		return this.rooms.start(session.user.id, id);
	}

	@ApiOperation({ summary: 'End the match for everyone (creator only)' })
	@ApiParam({ name: 'id', type: Number })
	@ApiOkResponse({ description: 'Room finished' })
	@ApiForbiddenResponse({ description: 'Only the creator can end the room' })
	@ApiConflictResponse({ description: 'Room is not in progress' })
	@Post(':id/end')
	end(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
		return this.rooms.end(session.user.id, id);
	}

	@ApiOperation({ summary: 'Leave a waiting room (members only, the creator must close instead)' })
	@ApiParam({ name: 'id', type: Number })
	@ApiOkResponse({ description: 'Left the room' })
	@ApiConflictResponse({ description: 'Room already started' })
	@Post(':id/leave')
	leave(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
		return this.rooms.leave(session.user.id, id);
	}

	@ApiOperation({ summary: 'Close a waiting room (creator only)' })
	@ApiParam({ name: 'id', type: Number })
	@ApiOkResponse({ description: 'Room closed' })
	@ApiForbiddenResponse({ description: 'Only the creator can close the room' })
	@ApiConflictResponse({ description: 'Only a waiting room can be closed' })
	@Delete(':id')
	close(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
		return this.rooms.close(session.user.id, id);
	}
}
