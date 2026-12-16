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
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiPayloadTooLargeResponse,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnsupportedMediaTypeResponse,
} from '@nestjs/swagger';
import { AllowAnonymous, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import type { Response } from 'express';
import { AvatarService } from './avatar.service.js';

@ApiTags('Users')
@Controller()
export class AvatarController {
  constructor(private readonly avatars: AvatarService) {}

  @ApiOperation({ summary: 'Upload your profile photo' })
  @ApiCookieAuth('better-auth.session_token')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['avatar'],
      properties: {
        avatar: {
          type: 'string',
          format: 'binary',
          description: 'Single-frame JPEG, PNG, or WebP, up to 5 MiB',
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Path to the stored WebP avatar',
    schema: {
      type: 'object',
      required: ['image'],
      properties: { image: { type: 'string' } },
    },
  })
  @ApiBadRequestResponse({ description: 'Missing or unreadable avatar' })
  @ApiUnauthorizedResponse({ description: 'Sign-in required' })
  @ApiNotFoundResponse({ description: 'Account not found' })
  @ApiPayloadTooLargeResponse({ description: 'Avatar exceeds 5 MiB' })
  @ApiUnsupportedMediaTypeResponse({ description: 'Use a single-frame JPEG, PNG, or WebP' })
  @Post('users/me/avatar')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('avatar', { limits: { fileSize: 5 * 1024 * 1024 } }))
  upload(@Session() session: UserSession, @UploadedFile() file?: { buffer: Buffer }) {
    return this.avatars.upload(session.user.id, file?.buffer);
  }

  @ApiOperation({ summary: 'Download a stored profile photo' })
  @ApiParam({ name: 'filename', description: 'WebP filename from an avatar path' })
  @ApiProduces('image/webp')
  @ApiOkResponse({ description: 'The avatar image', schema: { type: 'string', format: 'binary' } })
  @ApiNotFoundResponse({ description: 'Avatar not found' })
  @AllowAnonymous()
  @Get('avatars/:filename')
  async read(@Param('filename') filename: string, @Res({ passthrough: true }) response: Response) {
    const image = await this.avatars.read(filename);
    response.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(image, { type: 'image/webp' });
  }
}
