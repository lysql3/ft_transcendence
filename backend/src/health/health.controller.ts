import { Controller, Get } from '@nestjs/common';
import { ApiInternalServerErrorResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { HealthService } from './health.service.js';

@ApiTags('System')
@Controller('health')
@AllowAnonymous()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @ApiOperation({ summary: 'Check whether the API can query the database' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['db'],
      properties: { db: { type: 'string', enum: ['ok'] } },
    },
  })
  @ApiInternalServerErrorResponse({ description: 'The database check failed' })
  @Get()
  check() {
    return this.healthService.check();
  }
}
