import { Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { ChatService } from './chat.service.js';
import { ChatConversationResponseDto, ChatMessageResponseDto } from './dto/chat-response.dto.js';

@ApiTags('Chat')
@ApiCookieAuth('better-auth.session_token')
@ApiUnauthorizedResponse({ description: 'Sign-in required' })
@Controller('chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @ApiOperation({ summary: 'Open or create the conversation with a friend' })
  @ApiParam({ name: 'userId', type: String, description: 'User ID of an accepted friend' })
  @ApiCreatedResponse({ description: 'The existing or newly created conversation', type: ChatConversationResponseDto })
  @ApiForbiddenResponse({ description: 'You can only open a conversation with an accepted friend' })
  @Post('with/:userId')
  open(@Session() session: UserSession, @Param('userId') userId: string) {
    return this.chat.getOrCreateWith(session.user.id, userId);
  }

  @ApiOperation({
    summary: 'Read the latest messages in a conversation you belong to',
    description: 'Returns up to 50 messages in descending message ID order. Clients send messages through the Socket.IO chat:send event.',
  })
  @ApiParam({ name: 'conversationId', schema: { type: 'integer' } })
  @ApiQuery({
    name: 'cursor',
    required: false,
    schema: { type: 'integer' },
    description: 'ID of the last message from the previous page. Omit for the first page.',
  })
  @ApiOkResponse({ type: [ChatMessageResponseDto] })
  @ApiBadRequestResponse({ description: 'Conversation ID must be an integer' })
  @ApiNotFoundResponse({ description: 'Conversation unavailable for this account' })
  @Get(':conversationId/messages')
  messages(
    @Session() session: UserSession,
    @Param('conversationId', ParseIntPipe) conversationId: number,
    @Query('cursor') cursor?: string,
  ) {
    return this.chat.listMessages(session.user.id, conversationId, 50, cursor ? Number(cursor) : undefined);
  }
}
