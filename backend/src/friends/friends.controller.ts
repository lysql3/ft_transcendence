import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Query,
} from '@nestjs/common';
import {
  ApiBody, ApiCookieAuth, ApiConflictResponse, ApiCreatedResponse,
  ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags,
} from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { FriendsService } from './friends.service.js';
import { SendFriendRequestDto } from './dto/send-friend-request.dto.js';
import { ListRequestsQueryDto } from './dto/list-requests-query.dto.js';
import { AcceptedFriendshipDto, FriendshipDto } from './dto/friend.dto.js';

@ApiTags('Friends')
@ApiCookieAuth('better-auth.session_token')
@Controller('friends')
export class FriendsController {
  constructor(private readonly friends: FriendsService) {}

  @ApiOperation({ summary: 'List my accepted friends and their online status' })
  @ApiOkResponse({ type: [AcceptedFriendshipDto] })
  @Get()
  list(@Session() session: UserSession) {
    return this.friends.listFriends(session.user.id);
  }

  @ApiOperation({ summary: 'List pending friend requests (incoming or outgoing)' })
  @ApiQuery({ name: 'direction', enum: ['incoming', 'outgoing'], required: false })
  @ApiOkResponse({ type: [FriendshipDto] })
  @Get('requests')
  requests(@Session() session: UserSession, @Query() query: ListRequestsQueryDto) {
    return this.friends.listRequests(session.user.id, query.direction ?? 'incoming');
  }

  @ApiOperation({ summary: 'Send a friend request by username' })
  @ApiBody({ type: SendFriendRequestDto })
  @ApiCreatedResponse({ description: 'Request created' })
  @ApiNotFoundResponse({ description: 'No user with this username' })
  @ApiConflictResponse({ description: 'Already friends, or request already exists' })
  @Post('requests')
  send(@Session() session: UserSession, @Body() dto: SendFriendRequestDto) {
    return this.friends.sendRequest(session.user.id, dto.username);
  }

  @ApiOperation({ summary: 'Accept a friend request you received' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: FriendshipDto })
  @ApiNotFoundResponse({ description: 'Request not found' })
  @Post('requests/:id/accept')
  accept(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
    return this.friends.accept(session.user.id, id);
  }

  @ApiOperation({ summary: 'Decline, cancel, or remove a friendship' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ description: 'Removed' })
  @ApiNotFoundResponse({ description: 'Friendship not found' })
  @Delete(':id')
  remove(@Session() session: UserSession, @Param('id', ParseIntPipe) id: number) {
    return this.friends.remove(session.user.id, id);
  }
}
