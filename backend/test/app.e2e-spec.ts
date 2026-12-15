import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import { AuthService } from '@thallesp/nestjs-better-auth';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { setupSwagger } from './../src/swagger.js';

type TestAuth = {
  api: {
    getSession(input: { headers: Headers }): Promise<{ user: { id: string } } | null>;
  };
};

describe('API access (e2e)', () => {
  let app: INestApplication;
  const memberCookie = 'test-session=member';
  const outsiderCookie = 'test-session=outsider';
  const room = { id: 1, code: 'private-room', visibility: 'private' };
  const upsert = vi.fn().mockResolvedValue({ userId: 'member', bio: 'Hello' });

  beforeAll(async () => {
    const prisma = {
      user: {
        count: vi.fn().mockResolvedValue(0),
        findUnique: vi.fn().mockResolvedValue({ id: 'member' }),
      },
      userProfile: { upsert },
      language: { findMany: vi.fn().mockResolvedValue([{ id: 1, name: 'python' }]) },
      room: {
        updateManyAndReturn: vi.fn().mockResolvedValue([]),
        findMany: vi.fn(({ where }) => (
          where.visibility === 'public' ? [{ id: 2 }] : [{ id: 1 }, { id: 2 }]
        )),
        findUnique: vi.fn(({ where }) => {
          if (where.code === 'public-room' && where.OR?.[0]?.visibility === 'public') {
            return { id: 2, code: 'public-room', visibility: 'public' };
          }
          return where.code === room.code && where.OR?.[1]?.members?.some?.userId === 'member'
            ? room
            : null;
        }),
      },
    };
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    const auth = moduleFixture.get<AuthService<TestAuth>>(AuthService);
    vi.spyOn(auth.api, 'getSession').mockImplementation(async ({ headers }) => {
      const cookie = headers.get('cookie');
      if (cookie === memberCookie) return { user: { id: 'member' } };
      if (cookie === outsiderCookie) return { user: { id: 'outsider' } };
      return null;
    });

    app = moduleFixture.createNestApplication({ bodyParser: false });
    app.getHttpAdapter().getInstance().set('trust proxy', 1);
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await setupSwagger(app);
    await app.init();
  });

  it('serves the diagnostic greeting to a signed-in user', () => {
    return request(app.getHttpServer())
      .get('/api')
      .set('Cookie', memberCookie)
      .expect(200)
      .expect('Hello World!');
  });

  it('/api/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect({ db: 'ok' });
  });

  it('/api/whoami (GET) uses forwarded request details', () => {
    return request(app.getHttpServer())
      .get('/api/whoami')
      .set('Cookie', memberCookie)
      .set('X-Forwarded-For', '203.0.113.10')
      .set('X-Forwarded-Proto', 'https')
      .expect(200)
      .expect({ ip: '203.0.113.10', protocol: 'https', secure: true });
  });

  it.each([
    '/api', '/api/whoami', '/api/problem', '/api/problem/even-or-odd', '/api/language',
    '/api/users/me', '/api/analytics/me', '/api/submission/1', '/api/room/private-room',
  ])('requires a session for GET %s', (path) => {
    return request(app.getHttpServer()).get(path).expect(401);
  });

  it.each(['/api/run', '/api/submission'])('requires a session for POST %s', (path) => {
    return request(app.getHttpServer()).post(path).send({}).expect(401);
  });

  it.each([
    ['post', '/api/problem'], ['patch', '/api/problem/1'], ['delete', '/api/problem/1'],
    ['post', '/api/problem/1/tests'], ['delete', '/api/problem/1/tests/1'],
    ['post', '/api/language'], ['delete', '/api/language/1'],
    ['get', '/api/judge/languages'], ['post', '/api/judge/test'],
  ] as const)('has no legacy %s %s route for signed-in players', (method, path) => {
    return request(app.getHttpServer())[method](path).set('Cookie', memberCookie).expect(404);
  });

  it('keeps the language list available to signed-in players', () => {
    return request(app.getHttpServer())
      .get('/api/language').set('Cookie', memberCookie)
      .expect(200, [{ id: 1, name: 'python' }]);
  });

  it('keeps the Better Auth session endpoint available to guests', () => {
    return request(app.getHttpServer()).get('/api/auth/get-session').expect(200);
  });

  it('rejects profile mutations from an untrusted browser origin', async () => {
    upsert.mockClear();
    await request(app.getHttpServer())
      .patch('/api/users/me/profile').set('Cookie', memberCookie)
      .set('Origin', 'https://untrusted.example').send({ bio: 'Hello' })
      .expect(403);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('accepts a profile mutation from the configured browser origin', () => {
    return request(app.getHttpServer())
      .patch('/api/users/me/profile').set('Cookie', memberCookie)
      .set('Origin', 'http://localhost:5173').send({ bio: 'Hello' })
      .expect(200, { userId: 'member', bio: 'Hello' });
  });

  it('serves private room details to a member', () => {
    return request(app.getHttpServer())
      .get('/api/room/private-room').set('Cookie', memberCookie).expect(200, room);
  });

  it('keeps private room details from a signed-in non-member', () => {
    return request(app.getHttpServer())
      .get('/api/room/private-room').set('Cookie', outsiderCookie).expect(404);
  });

  it('keeps public room details available to a signed-in non-member', () => {
    return request(app.getHttpServer())
      .get('/api/room/public-room').set('Cookie', outsiderCookie).expect(200);
  });

  it('limits public match history to public rooms', () => {
    return request(app.getHttpServer()).get('/api/users/player/matches').expect(200, [{ id: 2 }]);
  });

  it('includes private rooms in your own match history', () => {
    return request(app.getHttpServer())
      .get('/api/users/me/matches').set('Cookie', memberCookie).expect(200, [{ id: 1 }, { id: 2 }]);
  });

  it('rejects a Socket.IO handshake from an untrusted browser origin', () => {
    return request(app.getHttpServer())
      .get('/socket.io/?EIO=4&transport=polling').set('Origin', 'https://untrusted.example')
      .expect(403);
  });

  it('documents the application operations and their session requirements', async () => {
    const { body } = await request(app.getHttpServer()).get('/api/docs-json').expect(200);
    const document = body as OpenAPIObject;
    expect(document.components?.securitySchemes?.['better-auth.session_token']).toMatchObject({
      type: 'apiKey', in: 'cookie', name: 'better-auth.session_token',
    });
    expect(document.paths['/api/health'].get?.security).toBeUndefined();
    expect(document.paths['/api/users/me'].get?.security).toEqual([{ 'better-auth.session_token': [] }]);
    expect(document.paths['/api/users/me/avatar'].post?.requestBody).toHaveProperty('content.multipart/form-data');
    for (const path of Object.values(document.paths)) {
      for (const operation of [path.get, path.post, path.patch, path.delete, path.put]) {
        if (!operation) continue;
        expect(operation.summary).toBeTruthy();
        expect(operation.tags?.length).toBeGreaterThan(0);
        expect(Object.keys(operation.responses).some((status) => status.startsWith('2'))).toBe(true);
      }
    }
  });

  it('documents Better Auth and email verification in the same-origin explorer', async () => {
    const { body } = await request(app.getHttpServer()).get('/api/docs-auth-json').expect(200);
    const document = body as OpenAPIObject;
    expect(document.servers).toEqual([{ url: '/api/auth' }]);
    expect(document.paths['/sign-in/email'].post?.security).toEqual([]);
    expect(document.paths['/sign-in/email'].post?.responses['200']).toHaveProperty('content.application/json.schema.anyOf');
    expect(document.paths['/two-factor/verify-otp'].post?.security).toEqual([{ emailOtpChallenge: [] }]);
    expect(document.paths['/two-factor/verify-otp'].post?.requestBody).toHaveProperty('required', true);
    expect(document.paths['/update-user'].post?.security).toEqual([{ 'better-auth.session_token': [] }]);
    await request(app.getHttpServer()).get('/api/auth/open-api/generate-schema').expect(404);
    await request(app.getHttpServer()).get('/api/docs/swagger-ui-init.js').expect(200).expect(/Authentication API/);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await app.close();
  });
});
