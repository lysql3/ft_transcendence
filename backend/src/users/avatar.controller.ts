import {
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AllowAnonymous, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import type { Response } from 'express';
import { AvatarService } from './avatar.service.js';

@Controller()
export class AvatarController {
  constructor(private readonly avatars: AvatarService) {}

  @Post('users/me/avatar')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('avatar', { limits: { fileSize: 5 * 1024 * 1024 } }))
  upload(@Session() session: UserSession, @UploadedFile() file?: { buffer: Buffer }) {
    return this.avatars.upload(session.user.id, file?.buffer);
  }

  @AllowAnonymous()
  @Get('avatars/:filename')
  async read(@Param('filename') filename: string, @Res({ passthrough: true }) response: Response) {
    const image = await this.avatars.read(filename);
    response.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(image, { type: 'image/webp' });
  }
}
