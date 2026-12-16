import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { PlayerAnalyticsDto } from './analytics-response.dto.js';
import { AnalyticsService } from './analytics.service.js';

@ApiTags('Analytics')
@ApiCookieAuth('better-auth.session_token')
@ApiUnauthorizedResponse({ description: 'Sign-in required' })
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @ApiOperation({ summary: 'Get your challenge progress and match statistics' })
  @ApiOkResponse({ type: PlayerAnalyticsDto })
  @ApiNotFoundResponse({ description: 'Profile not found' })
  @Get('me')
  getMyStats(@Session() session: UserSession) {
    return this.analyticsService.getMyStats(session.user.id);
  }

  @ApiOperation({ summary: 'Get a player\'s challenge progress and match statistics' })
  @ApiParam({ name: 'username', example: 'alice_50' })
  @ApiOkResponse({ type: PlayerAnalyticsDto })
  @ApiNotFoundResponse({ description: 'Account or profile not found' })
  @Get(':username')
  getUserStats(@Param('username') username: string) {
    return this.analyticsService.getByUsername(username);
  }
}
