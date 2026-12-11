import { Test, TestingModule } from '@nestjs/testing';
import type { Socket } from 'socket.io';
import { ChatService } from '../chat/chat.service.js';
import { FriendsService } from '../friends/friends.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { RoomService } from '../room/room.service.js';
import { EventsGateway } from './events.gateway.js';

describe('EventsGateway', () => {
  let gateway: EventsGateway;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsGateway,
        { provide: 'AUTH', useValue: { api: { getSession: vi.fn() } } },
        { provide: ChatService, useValue: { send: vi.fn() } },
        { provide: RealtimeService, useValue: {} },
        { provide: RoomService, useValue: { isMember: vi.fn() } },
        { provide: FriendsService, useValue: { listAcceptedFriendIds: vi.fn() } },
      ],
    }).compile();

    gateway = module.get<EventsGateway>(EventsGateway);
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  it('should reply pong with server timestamp on ping', () => {
    const mockSocket = { id: 'test-client-id' } as Socket;
    const response = gateway.handlePing(mockSocket, { test: 123 });

    expect(response).toBeDefined();
    expect(response.event).toBe('pong');
    expect(response.data).toBeDefined();
    expect(typeof response.data.timestamp).toBe('string');
    expect(new Date(response.data.timestamp).getTime()).not.toBeNaN();
    expect(response.data.clientData).toEqual({ test: 123 });
  });
});
