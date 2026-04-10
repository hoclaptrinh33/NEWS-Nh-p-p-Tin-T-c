import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { buildSuccessResponse, resolveRequestId } from '../common/utils/request-meta.util';
import { REFRESH_TOKEN_COOKIE } from './auth.constants';
import { AuthService } from './auth.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { CsrfGuard } from './guards/csrf.guard';
import { JwtCookieAuthGuard } from './guards/jwt-cookie-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('csrf')
  getCsrfToken(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const csrfData = this.authService.issueCsrfToken(response);
    return buildSuccessResponse(csrfData, resolveRequestId(request));
  }

  @Post('login')
  async login(
    @Body() loginDto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const user = await this.authService.validateLogin(loginDto.email, loginDto.password);
    await this.authService.issueAuthCookies(response, user);

    return buildSuccessResponse(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          roles: user.roleCodes,
        },
        permissions: user.permissions,
      },
      resolveRequestId(request),
    );
  }

  @Post('refresh')
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const refreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
    const user = await this.authService.refreshSession(refreshToken, response);

    return buildSuccessResponse(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          roles: user.roleCodes,
        },
        permissions: user.permissions,
      },
      resolveRequestId(request),
    );
  }

  @UseGuards(JwtCookieAuthGuard, CsrfGuard)
  @Post('logout')
  logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.authService.clearAuthCookies(response);

    return buildSuccessResponse(
      {
        message: 'Đăng xuất thành công',
      },
      resolveRequestId(request),
    );
  }

  @Post('forgot-password')
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto, @Req() request: Request) {
    await this.authService.createForgotPasswordRequest(forgotPasswordDto);

    return buildSuccessResponse(
      {
        message: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu.',
      },
      resolveRequestId(request),
    );
  }

  @Post('reset-password')
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto, @Req() request: Request) {
    await this.authService.resetPassword(resetPasswordDto);

    return buildSuccessResponse(
      {
        message: 'Đặt lại mật khẩu thành công',
      },
      resolveRequestId(request),
    );
  }
}
