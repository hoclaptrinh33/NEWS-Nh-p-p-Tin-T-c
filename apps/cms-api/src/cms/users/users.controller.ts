import { Body, Controller, Get, Param, Patch, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { RequirePermission } from '../../auth/decorators/require-permission.decorator';
import { CsrfGuard } from '../../auth/guards/csrf.guard';
import { JwtCookieAuthGuard } from '../../auth/guards/jwt-cookie-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { buildSuccessResponse, resolveRequestId } from '../../common/utils/request-meta.util';
import { UpdateUserRolesDto } from './dto/update-user-roles.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UsersService } from './users.service';

@Controller('cms/users')
@UseGuards(JwtCookieAuthGuard, CsrfGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermission('users.read')
  async listUsers(@Req() request: Request) {
    const users = await this.usersService.listUsers();
    return buildSuccessResponse(users, resolveRequestId(request));
  }

  @Patch(':id/roles')
  @RequirePermission('users.manage_roles')
  async updateUserRoles(
    @Param('id') userId: string,
    @Body() updateUserRolesDto: UpdateUserRolesDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const user = await this.usersService.updateUserRoles(userId, updateUserRolesDto, actor);
    return buildSuccessResponse(user, resolveRequestId(request));
  }

  @Patch(':id/status')
  @RequirePermission('users.manage_roles')
  async updateUserStatus(
    @Param('id') userId: string,
    @Body() updateUserStatusDto: UpdateUserStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const user = await this.usersService.updateUserStatus(userId, updateUserStatusDto, actor);
    return buildSuccessResponse(user, resolveRequestId(request));
  }
}
