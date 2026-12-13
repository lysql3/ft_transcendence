import { Controller, Get, Param, Query } from '@nestjs/common';
import { Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { ProblemService } from './problem.service.js';
import { ListProblemsQueryDto } from './dto/list-problems-query.dto.js';

@Controller('problem')
export class ProblemController {
	constructor(private readonly problemService: ProblemService) {}

	@Get()
	findAll(@Query() query: ListProblemsQueryDto, @Session() session: UserSession) {
		return this.problemService.findAll(query, session.user.id);
	}

	@Get(':slug')
	findOne(@Param('slug') slug: string) {
		return this.problemService.findOneBySlug(slug);
	}
}
