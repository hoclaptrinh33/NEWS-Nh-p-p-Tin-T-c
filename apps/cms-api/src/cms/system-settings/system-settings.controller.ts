import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { RequirePermission } from '../../auth/decorators/require-permission.decorator';
import { CsrfGuard } from '../../auth/guards/csrf.guard';
import { JwtCookieAuthGuard } from '../../auth/guards/jwt-cookie-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { buildSuccessResponse, resolveRequestId } from '../../common/utils/request-meta.util';
import { UpdateSystemSettingsDto } from './dto/update-system-settings.dto';
import { SystemSettingsService } from './system-settings.service';

@Controller('cms/system-settings')
@UseGuards(JwtCookieAuthGuard, CsrfGuard, PermissionsGuard)
export class SystemSettingsController {
  constructor(private readonly systemSettingsService: SystemSettingsService) {}

  @Get()
  @RequirePermission('system.manage_env_settings')
  async listSettings(@Req() request: Request) {
    const settings = this.systemSettingsService.listSettings();
    return buildSuccessResponse(settings, resolveRequestId(request));
  }

  @Patch()
  @RequirePermission('system.manage_env_settings')
  async updateSettings(
    @Body() updateSystemSettingsDto: UpdateSystemSettingsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const result = await this.systemSettingsService.updateSettings(updateSystemSettingsDto, actor);
    return buildSuccessResponse(result, resolveRequestId(request));
  }
}