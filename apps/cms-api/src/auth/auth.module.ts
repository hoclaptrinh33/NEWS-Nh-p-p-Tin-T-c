import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CsrfGuard } from './guards/csrf.guard';
import { JwtCookieAuthGuard } from './guards/jwt-cookie-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';

@Module({
  imports: [JwtModule.register({}) as any],
  controllers: [AuthController],
  providers: [AuthService, JwtCookieAuthGuard, PermissionsGuard, CsrfGuard],
  exports: [JwtModule, AuthService, JwtCookieAuthGuard, PermissionsGuard, CsrfGuard],
})
export class AuthModule {}
