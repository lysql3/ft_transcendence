import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class BrowserOriginGuard implements CanActivate {
  private readonly frontendOrigin = process.env.FRONTEND_URL ?? 'http://localhost:5173';

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;

    const request = context.switchToHttp().getRequest<Request>();
    const origin = request.get('Origin');
    if (!safeMethods.has(request.method) && origin !== undefined && origin !== this.frontendOrigin) {
      throw new ForbiddenException('Request origin is not trusted');
    }
    return true;
  }
}
