import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateUserRolesDto } from './dto/update-user-roles.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

@Injectable()
export class UsersService {
  constructor(private readonly prismaService: PrismaService) {}

  async listUsers() {
    const users = await this.prismaService.user.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        roles: {
          include: {
            role: {
              select: {
                code: true,
                name: true,
              },
            },
          },
        },
      },
    });

    return users.map((user: {
      id: bigint;
      email: string;
      fullName: string;
      status: string;
      createdAt: Date;
      updatedAt: Date;
      roles: Array<{
        role: {
          code: string;
          name: string;
        };
      }>;
    }) => ({
      id: user.id.toString(),
      email: user.email,
      fullName: user.fullName,
      status: user.status,
      roleCodes: user.roles.map((item: { role: { code: string; name: string } }) => item.role.code),
      roles: user.roles.map((item: { role: { code: string; name: string } }) => ({
        code: item.role.code,
        name: item.role.name,
      })),
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    }));
  }

  async updateUserRoles(userIdRaw: string, updateUserRolesDto: UpdateUserRolesDto, actor: AuthenticatedUser) {
    const userId = this.parseBigInt(userIdRaw, 'ID người dùng không hợp lệ');
    const actorUserId = this.parseBigInt(actor.id, 'ID người dùng không hợp lệ');
    const roleCodes = this.normalizeRoleCodes(updateUserRolesDto.roleCodes);

    const targetUser = await this.prismaService.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        roles: {
          include: {
            role: {
              select: {
                code: true,
              },
            },
          },
        },
      },
    });

    if (!targetUser) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    if (targetUser.id === actorUserId) {
      throw new ConflictException('Không thể tự cập nhật vai trò của chính bạn');
    }

    const roles = await this.prismaService.role.findMany({
      where: {
        code: {
          in: roleCodes,
        },
      },
      select: {
        id: true,
        code: true,
      },
    });

    const foundRoleCodes = new Set(roles.map((role: { id: bigint; code: string }) => role.code));
    const missingRoleCodes = roleCodes.filter((roleCode) => !foundRoleCodes.has(roleCode));

    if (missingRoleCodes.length > 0) {
      throw new BadRequestException(`Vai trò không tồn tại: ${missingRoleCodes.join(', ')}`);
    }

    const currentRoleCodes = Array.from(
      new Set(targetUser.roles.map((item: { role: { code: string } }) => item.role.code)),
    );

    const currentlyIsAdmin = currentRoleCodes.includes('admin');
    const willBeAdmin = roleCodes.includes('admin');
    if (currentlyIsAdmin && !willBeAdmin) {
      const adminCount = await this.prismaService.userRole.count({
        where: {
          role: {
            code: 'admin',
          },
        },
      });

      if (adminCount <= 1) {
        throw new ConflictException('Hệ thống phải luôn có ít nhất một tài khoản admin');
      }
    }

    const [updatedUser] = await this.prismaService.$transaction([
      this.prismaService.user.update({
        where: {
          id: targetUser.id,
        },
        data: {
          roles: {
            deleteMany: {},
            create: roles.map((role: { id: bigint; code: string }) => ({
              roleId: role.id,
            })),
          },
        },
        include: {
          roles: {
            include: {
              role: {
                select: {
                  code: true,
                  name: true,
                },
              },
            },
          },
        },
      }),
      this.prismaService.auditLog.create({
        data: {
          actorUserId,
          resource: 'users',
          action: 'users.manage_roles',
          resourceId: targetUser.id.toString(),
          metadata: {
            oldRoleCodes: currentRoleCodes,
            newRoleCodes: roleCodes,
          },
        },
      }),
    ]);

    return {
      id: updatedUser.id.toString(),
      email: updatedUser.email,
      fullName: updatedUser.fullName,
      status: updatedUser.status,
      roleCodes: updatedUser.roles.map((item: { role: { code: string; name: string } }) => item.role.code),
      roles: updatedUser.roles.map((item: { role: { code: string; name: string } }) => ({
        code: item.role.code,
        name: item.role.name,
      })),
      updatedAt: updatedUser.updatedAt.toISOString(),
    };
  }

  async updateUserStatus(userIdRaw: string, updateUserStatusDto: UpdateUserStatusDto, actor: AuthenticatedUser) {
    const userId = this.parseBigInt(userIdRaw, 'ID người dùng không hợp lệ');
    const actorUserId = this.parseBigInt(actor.id, 'ID người dùng không hợp lệ');
    const nextStatus = updateUserStatusDto.status as UserStatus;

    const targetUser = await this.prismaService.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        roles: {
          include: {
            role: {
              select: {
                code: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!targetUser) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    if (targetUser.id === actorUserId) {
      throw new ConflictException('Không thể tự thay đổi trạng thái tài khoản của chính bạn');
    }

    if (targetUser.status === nextStatus) {
      throw new ConflictException('Trạng thái tài khoản không thay đổi');
    }

    const currentRoleCodes = Array.from(
      new Set(targetUser.roles.map((item: { role: { code: string; name: string } }) => item.role.code)),
    );
    const isTargetAdmin = currentRoleCodes.includes('admin');

    if (isTargetAdmin && nextStatus !== 'ACTIVE') {
      const activeAdminCount = await this.prismaService.userRole.count({
        where: {
          role: {
            code: 'admin',
          },
          user: {
            status: 'ACTIVE',
          },
        },
      });

      const isTargetCurrentlyActive = targetUser.status === 'ACTIVE';
      if (isTargetCurrentlyActive && activeAdminCount <= 1) {
        throw new ConflictException('Hệ thống phải luôn có ít nhất một tài khoản admin đang hoạt động');
      }
    }

    const [updatedUser] = await this.prismaService.$transaction([
      this.prismaService.user.update({
        where: {
          id: targetUser.id,
        },
        data: {
          status: nextStatus,
        },
        include: {
          roles: {
            include: {
              role: {
                select: {
                  code: true,
                  name: true,
                },
              },
            },
          },
        },
      }),
      this.prismaService.auditLog.create({
        data: {
          actorUserId,
          resource: 'users',
          action: 'users.update_status',
          resourceId: targetUser.id.toString(),
          metadata: {
            oldStatus: targetUser.status,
            newStatus: nextStatus,
            note: updateUserStatusDto.note,
          },
        },
      }),
    ]);

    return {
      id: updatedUser.id.toString(),
      email: updatedUser.email,
      fullName: updatedUser.fullName,
      status: updatedUser.status,
      roleCodes: updatedUser.roles.map((item: { role: { code: string; name: string } }) => item.role.code),
      roles: updatedUser.roles.map((item: { role: { code: string; name: string } }) => ({
        code: item.role.code,
        name: item.role.name,
      })),
      updatedAt: updatedUser.updatedAt.toISOString(),
    };
  }

  private parseBigInt(value: string, errorMessage: string): bigint {
    try {
      return BigInt(value);
    } catch {
      throw new BadRequestException(errorMessage);
    }
  }

  private normalizeRoleCodes(roleCodes: string[]): string[] {
    const normalized = Array.from(
      new Set(
        roleCodes
          .map((roleCode) => roleCode.trim().toLowerCase())
          .filter((roleCode) => roleCode.length > 0),
      ),
    );

    if (normalized.length === 0) {
      throw new BadRequestException('Yêu cầu ít nhất một vai trò hợp lệ');
    }

    return normalized;
  }
}
