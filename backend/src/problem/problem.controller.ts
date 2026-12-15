import { Controller, Get, Param, Query } from '@nestjs/common';
import {
	ApiBadRequestResponse,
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
import { ProblemService } from './problem.service.js';
import { ListProblemsQueryDto } from './dto/list-problems-query.dto.js';
import { ProblemDetailDto, ProblemPageDto } from './dto/problem-response.dto.js';

@ApiTags('Problems')
@ApiCookieAuth('better-auth.session_token')
@ApiUnauthorizedResponse({ description: 'A valid session is required' })
@Controller('problem')
export class ProblemController {
	constructor(private readonly problemService: ProblemService) {}

	@ApiOperation({ summary: 'Browse problems and see which ones you have solved' })
	@ApiOkResponse({ type: ProblemPageDto })
	@ApiBadRequestResponse({ description: 'Invalid catalog filters or pagination' })
	@Get()
	findAll(@Query() query: ListProblemsQueryDto, @Session() session: UserSession) {
		return this.problemService.findAll(query, session.user.id);
	}

	@ApiOperation({ summary: 'Read a problem description and its visible test cases' })
	@ApiParam({ name: 'slug', type: String, example: 'even-or-odd' })
	@ApiOkResponse({ type: ProblemDetailDto })
	@ApiNotFoundResponse({ description: 'No problem has this slug' })
	@Get(':slug')
	findOne(@Param('slug') slug: string, @Session() session: UserSession | null) {
		return this.problemService.findOneBySlug(slug, session?.user.id);
	}
}
