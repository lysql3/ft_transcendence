import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RunService } from './run.service.js';
import { RunCodeDto } from './dto/run-code.dto.js';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Code execution')
@ApiCookieAuth('better-auth.session_token')
@ApiUnauthorizedResponse({ description: 'A valid session is required' })
@Controller('run')
export class RunController {
  constructor(private readonly runService: RunService) {}

  @ApiOperation({ summary: 'Run code once and return its output without saving a submission' })
  @ApiBody({ type: RunCodeDto })
  @ApiCreatedResponse({
    description: 'Execution status, output, and resource measurements when available',
    schema: {
      type: 'object',
      required: ['status', 'stdout', 'stderr', 'compileOutput', 'time', 'memory'],
      properties: {
        status: {
          type: 'string',
          enum: ['accepted', 'wrong_answer', 'time_limit_exceeded', 'compilation_error', 'runtime_error', 'internal_error'],
        },
        stdout: { type: 'string', nullable: true },
        stderr: { type: 'string', nullable: true },
        compileOutput: { type: 'string', nullable: true },
        time: { type: 'string', nullable: true, example: '0.001' },
        memory: { type: 'integer', nullable: true, example: 1024 },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid input or unsupported language' })
  @ApiForbiddenResponse({ description: 'The request origin is untrusted' })
  @ApiTooManyRequestsResponse({ description: 'The code runner allows up to 10 requests per minute' })
  @ApiBadGatewayResponse({ description: 'The judge returned an unexpected response' })
  @ApiServiceUnavailableResponse({ description: 'The judge could not be reached' })
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post()
  run(@Body() dto: RunCodeDto) {
    return this.runService.run(dto);
  }
}
