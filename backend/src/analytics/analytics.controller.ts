import { Controller, Get, Param } from '@nestjs/common';
import { AllowAnonymous, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { AnalyticsService } from './analytics.service.js';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('me')
  getMyStats(@Session() session: UserSession) {
    return this.analyticsService.getMyStats(session.user.id);
  }

  @AllowAnonymous()
  @Get(':username')
  getUserStats(@Param('username') username: string) {
    return this.analyticsService.getByUsername(username);
  }
}
