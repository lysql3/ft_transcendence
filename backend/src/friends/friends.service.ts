import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';

const publicUser = {
  id: true,
  username: true,
  image: true,
  profile: { select: { elo: true } },
} satisfies Prisma.UserSelect;

function acceptedFriendshipsWhere(userId: string): Prisma.FriendshipWhereInput {
  return {
    status: 'accepted',
    OR: [{ requesterId: userId }, { addresseeId: userId }],
  };
}

@Injectable()
export class FriendsService {
  constructor(
	private readonly prisma: PrismaService,
	private readonly notifications: NotificationsService,
	private readonly realtime: RealtimeService,
  ) {}

  async listFriends(userId: string) {
    const rows = await this.prisma.friendship.findMany({
      where: acceptedFriendshipsWhere(userId),
      include: { requester: { select: publicUser }, addressee: { select: publicUser } },
      orderBy: { updatedAt: 'desc' },
    });

    return rows.map((friendship) => {
      const user = friendship.requesterId === userId ? friendship.addressee : friendship.requester;
      return {
        id: friendship.id,
        status: friendship.status,
        createdAt: friendship.createdAt,
        user,
        online: this.realtime.isUserOnline(user.id),
      };
    });
  }

  async listAcceptedFriendIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.friendship.findMany({
      where: acceptedFriendshipsWhere(userId),
      select: { requesterId: true, addresseeId: true },
    });
    return rows.map(({ requesterId, addresseeId }) =>
      requesterId === userId ? addresseeId : requesterId,
    );
  }

  async listRequests(userId: string, direction: 'incoming' | 'outgoing') {
    const rows = await this.prisma.friendship.findMany({
      where:
        direction === 'incoming'
          ? { addresseeId: userId, status: 'pending' }
          : { requesterId: userId, status: 'pending' },
      include: { requester: { select: publicUser }, addressee: { select: publicUser } },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((f) => ({
      id: f.id,
      status: f.status,
      createdAt: f.createdAt,
      user: direction === 'incoming' ? f.requester : f.addressee,
    }));
  }

  async sendRequest(userId: string, username: string) {
	  const target = await this.prisma.user.findUnique({
		  where: { username },
		  select: { id: true },
	  });
	  if (!target) throw new NotFoundException(`User "${username}" not found`);
	  if (target.id === userId) throw new BadRequestException('You cannot add yourself');

	  const existing = await this.prisma.friendship.findFirst({
		  where: {
			  OR: [
				  { requesterId: userId, addresseeId: target.id },
				  { requesterId: target.id, addresseeId: userId },
			  ],
		  },
	  });

	  if (existing?.status === 'accepted') {
		  throw new ConflictException('You are already friends');
	  }
	  if (existing?.requesterId === userId) {
		  throw new ConflictException('Friend request already sent');
	  }
	  if (existing) {
		  throw new ConflictException('This user already sent you a request, accept it instead');
	  }

	  const friendship = await this.prisma.friendship.create({
		  data: { requesterId: userId, addresseeId: target.id },
	  });

	  await this.notifications.notify(target.id, 'friend_request', {
		  friendshipId: friendship.id,
		  fromUserId: userId,
	  });

	  return friendship;
  }

  async accept(userId: string, id: number) {
    const friendship = await this.prisma.friendship.findUnique({ where: { id } });
    if (!friendship) throw new NotFoundException(`Friend request ${id} not found`);

    if (friendship.addresseeId !== userId) {
      throw new ForbiddenException('Only the recipient can accept this request');
    }
    if (friendship.status === 'accepted') {
      throw new ConflictException('Already accepted');
    }

	const updated = await this.prisma.friendship.update({
		where: { id },
		data: { status: 'accepted' },
	});

	await this.notifications.notify(friendship.requesterId, 'friend_accepted', {
		friendshipId: updated.id,
		byUserId: userId,
	});

    return updated;
  }

  async remove(userId: string, id: number) {
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        id,
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
    });
    if (!friendship) throw new NotFoundException(`Friendship ${id} not found`);

    await this.prisma.friendship.delete({ where: { id } });
    return { message: 'Friendship removed' };
  }

  async areFriends(a: string, b: string) {
    const f = await this.prisma.friendship.findFirst({
      where: {
        status: 'accepted',
        OR: [
          { requesterId: a, addresseeId: b },
          { requesterId: b, addresseeId: a },
        ],
      },
    });
    return !!f;
  }
}
