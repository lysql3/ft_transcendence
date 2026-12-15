import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ maxLength: 280, example: 'I enjoy algorithm challenges.' })
  @IsOptional()
  @IsString()
  @MaxLength(280)
  bio?: string;
}
