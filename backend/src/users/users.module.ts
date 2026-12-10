import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AvatarController } from './avatar.controller.js';
import { AvatarService } from './avatar.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [UsersController, AvatarController],
  providers: [UsersService, AvatarService],
  exports: [UsersService],
})
export class UsersModule {}
