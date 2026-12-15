import { Controller, Get, Req } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { AppService } from './app.service.js';

@ApiTags('System')
@ApiCookieAuth('better-auth.session_token')
@ApiUnauthorizedResponse({ description: 'A valid session is required' })
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @ApiOperation({ summary: 'Read the API greeting' })
  @ApiOkResponse({
    content: { 'text/html': { schema: { type: 'string', example: 'Hello World!' } } },
  })
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @ApiOperation({ summary: 'Inspect the connection details seen by the API' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['protocol', 'secure'],
      properties: {
        ip: { type: 'string', example: '203.0.113.10' },
        protocol: { type: 'string', example: 'https' },
        secure: { type: 'boolean', example: true },
      },
    },
  })
  @Get('whoami')
  getWhoAmI(@Req() request: Request) {
    return {
      ip: request.ip,
      protocol: request.protocol,
      secure: request.secure,
    };
  }
}
