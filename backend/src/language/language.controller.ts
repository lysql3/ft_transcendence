import { Controller, Get } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { LanguageService } from './language.service.js';

@ApiTags('Languages')
@ApiCookieAuth('better-auth.session_token')
@ApiUnauthorizedResponse({ description: 'A valid session is required' })
@Controller('language')
export class LanguageController {
  constructor(private readonly languageService: LanguageService) {}

  @ApiOperation({ summary: 'List programming languages in alphabetical order' })
  @ApiOkResponse({
    schema: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'name'],
        properties: {
          id: { type: 'integer', example: 2 },
       },
      },
    },
  })
  @Get()
  findAll() {
    return this.languageService.findAll();
  }
}
