import type { FriendsService } from '../friends/friends.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ChatService } from './chat.service.js';

describe('ChatService.send', () => {
  const member = 'member';
  const recipient = 'recipient';

  function createService(areFriends: boolean) {
    const createMessage = vi.fn().mockResolvedValue({ id: 2 });
    const prisma = {
      conversation: { findFirst: vi.fn().mockResolvedValue({ userLowId: member, userHighId: recipient }) },
      message: { create: createMessage },
    } as unknown as PrismaService;
    const friends = { areFriends: vi.fn().mockResolvedValue(areFriends) } as unknown as FriendsService;
    return { service: new ChatService(prisma, friends), createMessage };
  }

  it('saves messages to an existing conversation between friends', async () => {
    const { service, createMessage } = createService(true);
    await expect(service.send(member, 1, 'Hello')).resolves.toEqual({ message: { id: 2 }, recipientId: recipient });
    expect(createMessage).toHaveBeenCalledWith({ data: { conversationId: 1, senderId: member, content: 'Hello' } });
  });

  it('rejects new messages after a friendship is removed', async () => {
    const { service, createMessage } = createService(false);
    await expect(service.send(member, 1, 'Hello')).rejects.toThrow('You can only chat with your friends');
    expect(createMessage).not.toHaveBeenCalled();
  });
});
