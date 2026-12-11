import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { PrismaService } from '../prisma/prisma.service.js';

const avatarUrlPrefix = '/api/avatars/';
const avatarFilename = /^[0-9a-f]{32}-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/;
const acceptedFormats = new Set(['jpeg', 'png', 'webp']);

@Injectable()
export class AvatarService {
  private readonly logger = new Logger(AvatarService.name);
  private readonly directory = resolve(process.env.AVATAR_STORAGE_DIR || '../data/avatars');

  constructor(private readonly prisma: PrismaService) {}

  async upload(userId: string, source?: Buffer) {
    if (!source?.length) throw new BadRequestException('An avatar file is required');

    const image = await this.process(source);
    // An account may reference an arbitrary image URL. Delete only files owned by this account.
    const ownerPrefix = createHash('sha256').update(userId).digest('hex').slice(0, 32) + '-';
    const filename = `${ownerPrefix}${randomUUID()}.webp`;
    const url = avatarUrlPrefix + filename;

    await mkdir(this.directory, { recursive: true });
    await writeFile(join(this.directory, filename), image, { flag: 'wx' });

    let previousImage: string | null;
    try {
      previousImage = await this.prisma.$transaction(async (tx) => {
        // Serialize avatar replacements so each upload cleans up only its predecessor.
        const [user] = await tx.$queryRaw<{ image: string | null }[]>`
          SELECT "image" FROM "user" WHERE "id" = ${userId} FOR UPDATE
        `;
        if (!user) throw new NotFoundException('User not found');
        await tx.user.update({ where: { id: userId }, data: { image: url } });
        return user.image;
      });
    } catch (error) {
      await this.removeFile(filename);
      throw error;
    }

    if (previousImage?.startsWith(avatarUrlPrefix + ownerPrefix)) {
      const previousFilename = previousImage.slice(avatarUrlPrefix.length);
      if (avatarFilename.test(previousFilename)) await this.removeFile(previousFilename);
    }

    return { image: url };
  }

  async read(filename: string) {
    if (!avatarFilename.test(filename)) throw new NotFoundException('Avatar not found');

    try {
      return await readFile(join(this.directory, filename));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException('Avatar not found');
      }
      throw error;
    }
  }

  private async process(source: Buffer) {
    try {
      const image = sharp(source, { limitInputPixels: 25_000_000 });
      const { format, pages } = await image.metadata();
      if (!acceptedFormats.has(format) || (pages ?? 1) > 1) {
        throw new UnsupportedMediaTypeException('Use a single-frame JPEG, PNG, or WebP image');
      }
      return await image.autoOrient().resize(256, 256, { fit: 'cover' }).webp({ quality: 85 }).toBuffer();
    } catch (error) {
      if (error instanceof UnsupportedMediaTypeException) throw error;
      throw new BadRequestException('Avatar must be a readable image of up to 25 megapixels');
    }
  }

  private async removeFile(filename: string) {
    try {
      await rm(join(this.directory, filename), { force: true });
    } catch (error) {
      this.logger.warn(`Could not remove avatar file: ${(error as NodeJS.ErrnoException).code}`);
    }
  }
}
