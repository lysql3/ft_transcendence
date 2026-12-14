import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { ChatService } from './chat.service.js';

@ApiTags('Chat')
@ApiCookieAuth('better-auth.session_token')
@Controller('chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @ApiOperation({ summary: 'Open or create the conversation with a friend' })
  @Post('with/:userId')
  open(@Session() session: UserSession, @Param('userId') userId: string) {
    return this.chat.getOrCreateWith(session.user.id, userId);
  }

  @ApiOperation({ summary: 'Message history, newest first, paginated by cursor' })
  @Get(':conversationId/messages')
  messages(
    @Session() session: UserSession,
    @Param('conversationId', ParseIntPipe) conversationId: number,
    @Query('cursor') cursor?: string,
  ) {
    return this.chat.listMessages(session.user.id, conversationId, 50, cursor ? Number(cursor) : undefined);
  }
}
