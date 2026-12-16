import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { FriendsService } from '../friends/friends.service.js';

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly friends: FriendsService,
  ) {}

  private pair(a: string, b: string) {
    return a < b ? { userLowId: a, userHighId: b } : { userLowId: b, userHighId: a };
  }

  async getOrCreateWith(userId: string, otherUserId: string) {
    await this.assertFriends(userId, otherUserId);

    const key = this.pair(userId, otherUserId);
    return this.prisma.conversation.upsert({
      where: { userLowId_userHighId: key },
      update: {},
      create: key,
    });
  }

  async listMessages(userId: string, conversationId: number, take = 50, cursor?: number) {
    await this.assertParticipant(userId, conversationId);
    return this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { id: 'desc' },
      take,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
  }

  async send(senderId: string, conversationId: number, content: string) {
    const conv = await this.assertParticipant(senderId, conversationId);
    const recipientId = conv.userLowId === senderId ? conv.userHighId : conv.userLowId;
    await this.assertFriends(senderId, recipientId);

    const message = await this.prisma.message.create({
      data: { conversationId, senderId, content },
    });
    return { message, recipientId };
  }

  private async assertFriends(userId: string, otherUserId: string) {
    if (!(await this.friends.areFriends(userId, otherUserId))) {
      throw new ForbiddenException('You can only chat with your friends');
    }
  }

  private async assertParticipant(userId: string, conversationId: number) {
    const conv = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        OR: [{ userLowId: userId }, { userHighId: userId }],
      },
    });
    if (!conv) throw new NotFoundException('Conversation not found');
    return conv;
  }
}
