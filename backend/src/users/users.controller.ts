import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AllowAnonymous, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { UsersService } from './users.service.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { PaginationQueryDto } from './dto/pagination-query.dto.js';
import {
  CurrentUserDto,
  LeaderboardPageDto,
  PublicUserDto,
  UserAccountDto,
  UserMatchDto,
  UserProfileResponseDto,
} from './dto/user-response.dto.js';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: 'Get your account and profile' })
  @ApiCookieAuth('better-auth.session_token')
  @ApiOkResponse({ type: CurrentUserDto })
  @ApiUnauthorizedResponse({ description: 'Sign-in required' })
  @ApiNotFoundResponse({ description: 'Account not found' })
  @Get('me')
  getMe(@Session() session: UserSession) {
    return this.usersService.getMe(session.user.id);
  }

  @ApiOperation({ summary: 'Update your name, username, or avatar URL' })
  @ApiCookieAuth('better-auth.session_token')
  @ApiBody({ type: UpdateUserDto })
  @ApiOkResponse({ type: UserAccountDto })
  @ApiBadRequestResponse({ description: 'Invalid account fields' })
  @ApiUnauthorizedResponse({ description: 'Sign-in required' })
  @ApiConflictResponse({ description: 'Username already taken' })
  @Patch('me')
  updateMe(@Session() session: UserSession, @Body() dto: UpdateUserDto) {
    return this.usersService.updateMe(session.user.id, dto);
  }

  @ApiOperation({ summary: 'Get your profile details' })
  @ApiCookieAuth('better-auth.session_token')
  @ApiOkResponse({ type: UserProfileResponseDto })
  @ApiUnauthorizedResponse({ description: 'Sign-in required' })
  @Get('me/profile')
  getMyProfile(@Session() session: UserSession) {
    return this.usersService.getMyProfile(session.user.id);
  }

  @ApiOperation({ summary: 'Update your profile bio' })
  @ApiCookieAuth('better-auth.session_token')
  @ApiBody({ type: UpdateProfileDto })
  @ApiOkResponse({ type: UserProfileResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid profile fields' })
  @ApiUnauthorizedResponse({ description: 'Sign-in required' })
  @Patch('me/profile')
  updateMyProfile(@Session() session: UserSession, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateMyProfile(session.user.id, dto);
  }

  @ApiOperation({ summary: 'Get your completed public and private matches' })
  @ApiCookieAuth('better-auth.session_token')
  @ApiOkResponse({ type: [UserMatchDto], description: 'Completed matches, newest first by end time' })
  @ApiUnauthorizedResponse({ description: 'Sign-in required' })
  @Get('me/matches')
  getMyMatches(@Session() session: UserSession) {
    return this.usersService.getMatchesOf(session.user.id);
  }

  @ApiOperation({ summary: 'Get a page of players ranked by XP' })
  @ApiOkResponse({ type: LeaderboardPageDto })
  @ApiBadRequestResponse({ description: 'Invalid pagination parameters' })
  @AllowAnonymous()
  @Get('leaderboard')
  leaderboard(@Query() query: PaginationQueryDto) {
    return this.usersService.leaderboard(query);
  }

  @ApiOperation({ summary: 'Get a public player profile by username' })
  @ApiParam({ name: 'username', example: 'alice_50' })
  @ApiOkResponse({ type: PublicUserDto })
  @ApiNotFoundResponse({ description: 'Username not found' })
  @AllowAnonymous()
  @Get(':username')
  getPublic(@Param('username') username: string) {
    return this.usersService.getPublicByUsername(username);
  }

  @ApiOperation({ summary: 'Get a player\'s completed public matches' })
  @ApiParam({ name: 'username', example: 'alice_50' })
  @ApiOkResponse({ type: [UserMatchDto], description: 'Completed public matches, newest first by end time' })
  @ApiNotFoundResponse({ description: 'Username not found' })
  @AllowAnonymous()
  @Get(':username/matches')
  getMatches(@Param('username') username: string) {
    return this.usersService.getMatchesByUsername(username);
  }
}
