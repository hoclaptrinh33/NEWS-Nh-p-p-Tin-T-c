import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Request } from 'express';
import { CSRF_TOKEN_COOKIE } from '../auth.constants';

@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method.toUpperCase())) {
      return true;
    }

    const csrfHeaderValue = request.headers['x-csrf-token'];
    const csrfHeaderToken = Array.isArray(csrfHeaderValue) ? csrfHeaderValue[0] : csrfHeaderValue;
    const csrfCookieToken = request.cookies?.[CSRF_TOKEN_COOKIE];

    if (!csrfHeaderToken || typeof csrfCookieToken !== 'string' || csrfHeaderToken !== csrfCookieToken) {
      throw new ForbiddenException('CSRF token không hợp lệ hoặc đã hết hạn');
    }

    return true;
  }
}
