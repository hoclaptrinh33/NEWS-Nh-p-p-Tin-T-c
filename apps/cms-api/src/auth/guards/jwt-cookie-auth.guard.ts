import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RequestWithUser } from '../../common/types/request-with-user.type';
import { AuthService } from '../auth.service';
import { ACCESS_TOKEN_COOKIE } from '../auth.constants';

interface JwtPayload {
  sub: string;
  email: string;
  roles: string[];
}

@Injectable()
export class JwtCookieAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = request.cookies?.[ACCESS_TOKEN_COOKIE];

    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: process.env.JWT_ACCESS_SECRET ?? 'dev_access_secret',
      });

      const authUser = await this.authService.getAuthUserById(payload.sub);
      if (!authUser) {
        throw new UnauthorizedException('Phiên đăng nhập đã hết hạn');
      }

      request.user = authUser;
      return true;
    } catch {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn');
    }
  }
}
