import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const roleDefinitions = [
  { code: 'writer', name: 'Writer' },
  { code: 'editor', name: 'Editor' },
  { code: 'admin', name: 'Admin' },
] as const;

const permissionDefinitions = [
  'articles.create',
  'articles.update_own',
  'articles.update_any',
  'articles.submit_review',
  'articles.approve',
  'articles.publish',
  'articles.unpublish',
  'articles.delete',
  'categories.read',
  'categories.manage',
  'tags.read',
  'tags.manage',
  'media.upload',
  'media.delete',
  'users.read',
  'users.manage_roles',
  'highlights.manual_override',
  'system.view_audit_logs',
  'system.manage_env_settings',
] as const;

const rolePermissionMapping: Record<string, string[]> = {
  writer: [
    'articles.create',
    'articles.update_own',
    'articles.submit_review',
    'categories.read',
    'tags.read',
    'tags.manage',
    'media.upload',
  ],
  editor: [
    'articles.create',
    'articles.update_own',
    'articles.update_any',
    'articles.submit_review',
    'articles.approve',
    'articles.publish',
    'articles.unpublish',
    'categories.read',
    'categories.manage',
    'tags.read',
    'tags.manage',
    'media.upload',
    'media.delete',
    'highlights.manual_override',
  ],
  admin: [...permissionDefinitions],
};

const categoryDefinitions = [
  { name: 'Bóng đá', slug: 'bong-da' },
  { name: 'Thế giới', slug: 'the-gioi' },
  { name: 'Xã hội', slug: 'xa-hoi' },
  { name: 'Văn hóa', slug: 'van-hoa' },
  { name: 'Kinh tế', slug: 'kinh-te' },
  { name: 'Giáo dục', slug: 'giao-duc' },
  { name: 'Thể thao', slug: 'the-thao' },
  { name: 'Giải trí', slug: 'giai-tri' },
  { name: 'Pháp luật', slug: 'phap-luat' },
  { name: 'Công nghệ', slug: 'cong-nghe' },
  { name: 'Khoa học', slug: 'khoa-hoc' },
  { name: 'Đời sống', slug: 'doi-song' },
  { name: 'Xe cộ', slug: 'xe-co' },
  { name: 'Nhà đất', slug: 'nha-dat' },
  { name: 'Tiện ích', slug: 'tien-ich' },
] as const;

async function seedRolesAndPermissions() {
  const roles = new Map<string, Awaited<ReturnType<typeof prisma.role.upsert>>>();
  const permissions = new Map<string, Awaited<ReturnType<typeof prisma.permission.upsert>>>();

  for (const role of roleDefinitions) {
    const roleRecord = await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name },
      create: role,
    });

    roles.set(role.code, roleRecord);
  }

  for (const permissionKey of permissionDefinitions) {
    const [resource, action] = permissionKey.split('.');

    const permissionRecord = await prisma.permission.upsert({
      where: {
        resource_action: {
          resource,
          action,
        },
      },
      update: {},
      create: {
        resource,
        action,
      },
    });

    permissions.set(permissionKey, permissionRecord);
  }

  for (const [roleCode, permissionKeys] of Object.entries(rolePermissionMapping)) {
    const role = roles.get(roleCode);
    if (!role) {
      continue;
    }

    for (const permissionKey of permissionKeys) {
      const permission = permissions.get(permissionKey);
      if (!permission) {
        continue;
      }

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id,
        },
      });
    }
  }
}

async function seedUsers() {
  const defaultPasswordHash = await bcrypt.hash('ChangeMe123!', 10);

  const userDefinitions = [
    {
      email: 'admin@nhipdaptintuc.local',
      fullName: 'Quản trị viên hệ thống',
      roleCode: 'admin',
    },
    {
      email: 'editor@nhipdaptintuc.local',
      fullName: 'Biên tập viên mặc định',
      roleCode: 'editor',
    },
    {
      email: 'writer@nhipdaptintuc.local',
      fullName: 'Tác giả mặc định',
      roleCode: 'writer',
    },
  ] as const;

  for (const userDefinition of userDefinitions) {
    const user = await prisma.user.upsert({
      where: {
        email: userDefinition.email,
      },
      update: {
        fullName: userDefinition.fullName,
        passwordHash: defaultPasswordHash,
        status: 'ACTIVE',
      },
      create: {
        email: userDefinition.email,
        fullName: userDefinition.fullName,
        passwordHash: defaultPasswordHash,
        status: 'ACTIVE',
      },
    });

    const role = await prisma.role.findUnique({
      where: {
        code: userDefinition.roleCode,
      },
    });

    if (!role) {
      continue;
    }

    await prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: user.id,
          roleId: role.id,
        },
      },
      update: {},
      create: {
        userId: user.id,
        roleId: role.id,
      },
    });
  }
}

async function seedCategories() {
  for (const categoryDefinition of categoryDefinitions) {
    await prisma.category.upsert({
      where: {
        slug: categoryDefinition.slug,
      },
      update: {
        name: categoryDefinition.name,
      },
      create: {
        name: categoryDefinition.name,
        slug: categoryDefinition.slug,
      },
    });
  }
}

async function main() {
  await seedRolesAndPermissions();
  await seedUsers();
  await seedCategories();

  console.log('Seed hoàn tất: roles, permissions, users, categories.');
}

main()
  .catch((error) => {
    console.error('Seed thất bại:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
