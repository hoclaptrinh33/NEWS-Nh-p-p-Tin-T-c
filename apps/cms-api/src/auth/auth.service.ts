import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { CookieOptions, Response } from 'express';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { PrismaService } from '../prisma/prisma.service';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_MAX_AGE_MS,
  CSRF_TOKEN_COOKIE,
  CSRF_TOKEN_MAX_AGE_MS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_MAX_AGE_MS,
} from './auth.constants';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

interface JwtPayload {
  sub: string;
  email: string;
  roles: string[];
}

interface UserWithRolesAndPermissions {
  id: bigint;
  email: string;
  fullName: string;
  passwordHash: string;
  status: string;
  roles: Array<{
    role: {
      code: string;
      permissions: Array<{
        permission: {
          resource: string;
          action: string;
        };
      }>;
    };
  }>;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async validateLogin(email: string, password: string): Promise<AuthenticatedUser> {
    const user = await this.findUserByEmail(email);

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Email hoặc mật khẩu không hợp lệ');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email hoặc mật khẩu không hợp lệ');
    }

    return this.toAuthenticatedUser(user);
  }

  async getAuthUserById(userId: string): Promise<AuthenticatedUser | null> {
    try {
      const user = await this.prismaService.user.findUnique({
        where: {
          id: BigInt(userId),
        },
        include: {
          roles: {
            include: {
              role: {
                include: {
                  permissions: {
                    include: {
                      permission: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!user || user.status !== 'ACTIVE') {
        return null;
      }

      return this.toAuthenticatedUser(user);
    } catch {
      return null;
    }
  }

  async issueAuthCookies(response: Response, user: AuthenticatedUser): Promise<void> {
    const payload = this.buildJwtPayload(user);

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.getAccessSecret(),
      expiresIn: this.getEnv('JWT_ACCESS_TTL', '15m') as any,
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.getRefreshSecret(),
      expiresIn: this.getEnv('JWT_REFRESH_TTL', '7d') as any,
    });

    response.cookie(ACCESS_TOKEN_COOKIE, accessToken, this.createCookieOptions(ACCESS_TOKEN_MAX_AGE_MS));
    response.cookie(REFRESH_TOKEN_COOKIE, refreshToken, this.createCookieOptions(REFRESH_TOKEN_MAX_AGE_MS));
  }

  issueCsrfToken(response: Response): { csrfToken: string; expiredAt: string } {
    const csrfToken = randomBytes(24).toString('hex');
    const expiredAt = new Date(Date.now() + CSRF_TOKEN_MAX_AGE_MS);

    response.cookie(CSRF_TOKEN_COOKIE, csrfToken, this.createCookieOptions(CSRF_TOKEN_MAX_AGE_MS));

    return {
      csrfToken,
      expiredAt: expiredAt.toISOString(),
    };
  }

  async refreshSession(refreshToken: string | undefined, response: Response): Promise<AuthenticatedUser> {
    if (!refreshToken) {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.getRefreshSecret(),
      });

      const user = await this.getAuthUserById(payload.sub);
      if (!user) {
        throw new UnauthorizedException('Phiên đăng nhập đã hết hạn');
      }

      await this.issueAuthCookies(response, user);
      return user;
    } catch {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn');
    }
  }

  clearAuthCookies(response: Response): void {
    response.clearCookie(ACCESS_TOKEN_COOKIE, this.createCookieOptions(ACCESS_TOKEN_MAX_AGE_MS));
    response.clearCookie(REFRESH_TOKEN_COOKIE, this.createCookieOptions(REFRESH_TOKEN_MAX_AGE_MS));
    response.clearCookie(CSRF_TOKEN_COOKIE, this.createCookieOptions(CSRF_TOKEN_MAX_AGE_MS));
  }

  async createForgotPasswordRequest(dto: ForgotPasswordDto): Promise<void> {
    const user = await this.prismaService.user.findUnique({
      where: {
        email: dto.email.trim().toLowerCase(),
      },
    });

    if (!user || user.status !== 'ACTIVE') {
      return;
    }

    await this.prismaService.passwordResetToken.updateMany({
      where: {
        userId: user.id,
        usedAt: null,
      },
      data: {
        usedAt: new Date(),
      },
    });

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.prismaService.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    if (this.getEnv('APP_ENV', 'development') === 'development') {
      // Dev mode only: in production this token must be delivered by email service.
      console.log(`[DEV][forgot-password] ${dto.email}: ${rawToken}`);
    }
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Xác nhận mật khẩu không khớp');
    }

    const tokenHash = this.hashToken(dto.token);
    const passwordResetToken = await this.prismaService.passwordResetToken.findUnique({
      where: {
        tokenHash,
      },
    });

    if (!passwordResetToken) {
      throw new BadRequestException('Token đặt lại mật khẩu không hợp lệ');
    }

    if (passwordResetToken.usedAt) {
      throw new BadRequestException('Token đặt lại mật khẩu đã được sử dụng');
    }

    if (passwordResetToken.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Token đặt lại mật khẩu đã hết hạn');
    }

    const newPasswordHash = await bcrypt.hash(dto.newPassword, 10);

    await this.prismaService.$transaction([
      this.prismaService.user.update({
        where: {
          id: passwordResetToken.userId,
        },
        data: {
          passwordHash: newPasswordHash,
        },
      }),
      this.prismaService.passwordResetToken.update({
        where: {
          id: passwordResetToken.id,
        },
        data: {
          usedAt: new Date(),
        },
      }),
    ]);
  }

  private async findUserByEmail(email: string): Promise<UserWithRolesAndPermissions | null> {
    const user = await this.prismaService.user.findUnique({
      where: {
        email: email.trim().toLowerCase(),
      },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return user as UserWithRolesAndPermissions | null;
  }

  private toAuthenticatedUser(user: UserWithRolesAndPermissions): AuthenticatedUser {
    const roleCodes = user.roles.map((userRole) => userRole.role.code);

    const permissionSet = new Set<string>();
    for (const userRole of user.roles) {
      for (const rolePermission of userRole.role.permissions) {
        permissionSet.add(`${rolePermission.permission.resource}.${rolePermission.permission.action}`);
      }
    }

    return {
      id: user.id.toString(),
      email: user.email,
      fullName: user.fullName,
      roleCodes,
      permissions: Array.from(permissionSet),
    };
  }

  private buildJwtPayload(user: AuthenticatedUser): JwtPayload {
    return {
      sub: user.id,
      email: user.email,
      roles: user.roleCodes,
    };
  }

  private createCookieOptions(maxAge: number): CookieOptions {
    const isProduction = this.getEnv('APP_ENV', 'development') === 'production';

    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge,
    };
  }

  private hashToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  private getAccessSecret(): string {
    return this.getEnv('JWT_ACCESS_SECRET', 'dev_access_secret');
  }

  private getRefreshSecret(): string {
    return this.getEnv('JWT_REFRESH_SECRET', 'dev_refresh_secret');
  }

  private getEnv(name: string, fallback: string): string {
    const value = process.env[name];
    return typeof value === 'string' && value.length > 0 ? value : fallback;
  }
}
