import type { PrismaClient } from '../generated/prisma/client.js';
import { githubWithDevSeedLink } from './dev-seed-github.js';

const { getUserInfo, verifyPassword } = vi.hoisted(() => ({
  getUserInfo: vi.fn(),
  verifyPassword: vi.fn(),
}));
vi.mock('better-auth/crypto', () => ({ verifyPassword }));
vi.mock('better-auth/social-providers', () => ({
  github: () => ({ getUserInfo }),
}));

const options = { clientId: 'dev-test' };
const findFirst = vi.fn();
const findUnique = vi.fn();
const updateMany = vi.fn();
const prisma = { account: { findFirst }, user: { findUnique, updateMany } } as unknown as PrismaClient;
const credential = { id: 'local-credential', accountId: 'local-user', password: 'fixture-hash' };

describe('first GitHub sign-in for seeded dev accounts', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('DEV_SEED_USERS', '1');
    vi.stubEnv('DEV_SEED_USER_1_EMAIL', 'seeded@example.test');
    vi.stubEnv('DEV_SEED_USER_1_PASSWORD', 'fixture-password');
    vi.stubEnv('DEV_SEED_USER_2_EMAIL', 'second@example.test');
    findFirst.mockResolvedValue(null);
    findUnique.mockResolvedValue({ id: 'local-user', accounts: [credential] });
    verifyPassword.mockResolvedValue(true);
  });

  afterEach(() => vi.unstubAllEnvs());

  it('requires both development mode and the seed switch', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(githubWithDevSeedLink(prisma, options)).toBe(options);
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('DEV_SEED_USERS', '0');
    expect(githubWithDevSeedLink(prisma, options)).toBe(options);
  });

  it.each([
    { email: 'seeded@example.test', emailVerified: false },
    { email: 'other@example.test', emailVerified: true },
  ])('leaves local verification alone for $email when verified=$emailVerified', async (user) => {
    const identity = { user, data: { id: 123 } };
    getUserInfo.mockResolvedValue(identity);

    const result = await githubWithDevSeedLink(prisma, options).getUserInfo?.({});

    expect(result).toBe(identity);
    expect(findFirst).not.toHaveBeenCalled();
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('requires the current local password for the exact GitHub-verified email', async () => {
    getUserInfo.mockResolvedValue({
      user: { email: 'Seeded@example.test', emailVerified: true },
      data: { id: 123 },
    });

    await githubWithDevSeedLink(prisma, options).getUserInfo?.({});

    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { email: 'seeded@example.test', emailVerified: false },
    }));
    expect(verifyPassword).toHaveBeenCalledWith({ hash: credential.password, password: 'fixture-password' });
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: 'local-user', email: 'seeded@example.test', emailVerified: false,
        accounts: { some: { ...credential, providerId: 'credential' } },
      },
      data: { emailVerified: true },
    });
  });

  it('leaves local verification alone when the configured password differs', async () => {
    getUserInfo.mockResolvedValue({
      user: { email: 'seeded@example.test', emailVerified: true },
      data: { id: 123 },
    });
    verifyPassword.mockResolvedValue(false);

    await githubWithDevSeedLink(prisma, options).getUserInfo?.({});

    expect(verifyPassword).toHaveBeenCalled();
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('leaves an existing GitHub link to Better Auth', async () => {
    getUserInfo.mockResolvedValue({
      user: { email: 'seeded@example.test', emailVerified: true },
      data: { id: 123 },
    });
    findFirst.mockResolvedValue({ id: 'existing-github-account' });

    await githubWithDevSeedLink(prisma, options).getUserInfo?.({});

    expect(findFirst).toHaveBeenCalledWith({
      where: { providerId: 'github', accountId: '123' },
      select: { id: true },
    });
    expect(updateMany).not.toHaveBeenCalled();
  });
});
