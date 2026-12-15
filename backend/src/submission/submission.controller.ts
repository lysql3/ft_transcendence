import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import {
	ApiBadRequestResponse,
	ApiBody,
	ApiConflictResponse,
	ApiCookieAuth,
	ApiCreatedResponse,
	ApiForbiddenResponse,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
	ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Session } from '@thallesp/nestjs-better-auth';
import { SubmissionService } from './submission.service.js';
import { CreateSubmissionDto } from './dto/create-submission.dto.js';
import { SubmissionResponseDto } from './dto/submission-response.dto.js';

@ApiTags('Submissions')
@ApiCookieAuth('better-auth.session_token')
@ApiUnauthorizedResponse({ description: 'A valid session is required' })
@Controller('submission')
export class SubmissionController {
	constructor(private readonly submissionService: SubmissionService) {}

	@ApiOperation({ summary: 'Submit code for judging in practice or an active match' })
	@ApiBody({ type: CreateSubmissionDto })
	@ApiCreatedResponse({ type: SubmissionResponseDto, description: 'Submission created with a pending verdict' })
	@ApiBadRequestResponse({ description: 'Invalid input, unsupported language, or the problem differs from the room problem' })
	@ApiForbiddenResponse({ description: 'The request origin is untrusted or you are not a member of the room' })
	@ApiNotFoundResponse({ description: 'The problem or room does not exist' })
	@ApiConflictResponse({ description: 'The match is not in progress or its timer has expired' })
	@Post()
	create(@Session() session: { user: { id: string } }, @Body() dto: CreateSubmissionDto) {
		return this.submissionService.create(session.user.id, dto);
	}

	@ApiOperation({ summary: 'List your submissions from newest to oldest' })
	@ApiQuery({ name: 'problemId', required: false, schema: { type: 'integer' }, description: 'Filter by problem ID' })
	@ApiOkResponse({ type: [SubmissionResponseDto] })
	@Get()
	findMine(
		@Session() session: { user: { id: string } },
		@Query('problemId') problemId?: string,
	) {
		return this.submissionService.findMine(session.user.id, problemId ? Number(problemId) : undefined);
	}

	@ApiOperation({ summary: 'Read the current verdict for one of your submissions' })
	@ApiParam({ name: 'id', schema: { type: 'integer' }, example: 1 })
	@ApiOkResponse({ type: SubmissionResponseDto })
	@ApiBadRequestResponse({ description: 'The submission ID must be an integer' })
	@ApiNotFoundResponse({ description: 'No submission with this ID belongs to you' })
	@Get(':id')
	findOne(
		@Session() session: { user: { id: string } },
		@Param('id', ParseIntPipe) id: number,
	) {
		return this.submissionService.findOne(id, session.user.id);
	}
}
