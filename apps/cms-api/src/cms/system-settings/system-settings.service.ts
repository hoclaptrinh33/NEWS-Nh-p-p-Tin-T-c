import { access, readFile, writeFile } from 'fs/promises';
import { BadRequestException, Injectable } from '@nestjs/common';
import { isAbsolute, resolve } from 'path';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { PrismaService } from '../../prisma/prisma.service';
import { SystemSettingUpdateItemDto, UpdateSystemSettingsDto } from './dto/update-system-settings.dto';

interface SettingDefinition {
  key: string;
  description: string;
  isSecret: boolean;
  writable: boolean;
  validate: (value: string) => void;
}

const SETTING_DEFINITIONS: SettingDefinition[] = [
  {
    key: 'APP_ENV',
    description: 'Môi trường chạy ứng dụng',
    isSecret: false,
    writable: true,
    validate: (value) => {
      const supportedValues = new Set(['local', 'development', 'staging', 'production']);
      if (!supportedValues.has(value.trim().toLowerCase())) {
        throw new BadRequestException('APP_ENV chỉ chấp nhận local, development, staging hoặc production');
      }
    },
  },
  {
    key: 'APP_PORT',
    description: 'Cổng chạy API',
    isSecret: false,
    writable: true,
    validate: (value) => {
      const port = Number.parseInt(value, 10);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new BadRequestException('APP_PORT phải là số nguyên trong khoảng 1..65535');
      }
    },
  },
  {
    key: 'ALLOWED_ORIGINS',
    description: 'Danh sách domain CORS, cách nhau bằng dấu phẩy',
    isSecret: false,
    writable: true,
    validate: (value) => {
      const normalized = value
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0);

      for (const origin of normalized) {
        try {
          const parsed = new URL(origin);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            throw new BadRequestException('ALLOWED_ORIGINS chỉ chấp nhận giao thức http/https');
          }
        } catch {
          throw new BadRequestException(`ALLOWED_ORIGINS chứa URL không hợp lệ: ${origin}`);
        }
      }
    },
  },
  {
    key: 'HOME_LAYOUT_VERSION',
    description: 'Version cache cho homepage layout',
    isSecret: false,
    writable: true,
    validate: (value) => {
      if (value.trim().length < 1 || value.trim().length > 80) {
        throw new BadRequestException('HOME_LAYOUT_VERSION phải có độ dài từ 1 đến 80 ký tự');
      }
    },
  },
  {
    key: 'CATEGORY_TREE_VERSION',
    description: 'Version cache cho category tree',
    isSecret: false,
    writable: true,
    validate: (value) => {
      if (value.trim().length < 1 || value.trim().length > 80) {
        throw new BadRequestException('CATEGORY_TREE_VERSION phải có độ dài từ 1 đến 80 ký tự');
      }
    },
  },
  {
    key: 'HIGHLIGHT_SCORE_THRESHOLD',
    description: 'Ngưỡng pass highlight',
    isSecret: false,
    writable: true,
    validate: (value) => {
      const threshold = Number.parseFloat(value);
      if (!Number.isFinite(threshold) || threshold < 0 || threshold > 10) {
        throw new BadRequestException('HIGHLIGHT_SCORE_THRESHOLD phải trong khoảng 0..10');
      }
    },
  },
  {
    key: 'HIGHLIGHTS_LIMIT',
    description: 'Số lượng bài nổi bật tối đa',
    isSecret: false,
    writable: true,
    validate: (value) => {
      const limit = Number.parseInt(value, 10);
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
        throw new BadRequestException('HIGHLIGHTS_LIMIT phải là số nguyên trong khoảng 1..50');
      }
    },
  },
  {
    key: 'AI_PIPELINE_CONCURRENCY',
    description: 'Số worker song song cho AI pipeline',
    isSecret: false,
    writable: true,
    validate: (value) => {
      const concurrency = Number.parseInt(value, 10);
      if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 20) {
        throw new BadRequestException('AI_PIPELINE_CONCURRENCY phải là số nguyên trong khoảng 1..20');
      }
    },
  },
  {
    key: 'OLLAMA_HOST',
    description: 'Endpoint Ollama server',
    isSecret: false,
    writable: true,
    validate: (value) => {
      try {
        const parsed = new URL(value);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new BadRequestException('OLLAMA_HOST chỉ chấp nhận giao thức http/https');
        }
      } catch {
        throw new BadRequestException('OLLAMA_HOST phải là URL hợp lệ');
      }
    },
  },
  {
    key: 'OLLAMA_MODEL',
    description: 'Tên model dùng cho tác vụ AI',
    isSecret: false,
    writable: true,
    validate: (value) => {
      if (value.trim().length < 1 || value.trim().length > 180) {
        throw new BadRequestException('OLLAMA_MODEL phải có độ dài từ 1 đến 180 ký tự');
      }
    },
  },
];

@Injectable()
export class SystemSettingsService {
  private readonly definitionMap = new Map<string, SettingDefinition>(
    SETTING_DEFINITIONS.map((definition) => [definition.key, definition]),
  );

  constructor(private readonly prismaService: PrismaService) {}

  listSettings() {
    const settings = SETTING_DEFINITIONS.map((definition) => {
      const rawValue = process.env[definition.key];
      const configured = rawValue !== undefined && rawValue.length > 0;

      return {
        key: definition.key,
        description: definition.description,
        writable: definition.writable,
        isSecret: definition.isSecret,
        configured,
        value: definition.isSecret ? this.maskSecret(rawValue) : (rawValue ?? ''),
      };
    });

    return {
      items: settings,
      totalItems: settings.length,
      updatedAt: new Date().toISOString(),
    };
  }

  async updateSettings(updateSystemSettingsDto: UpdateSystemSettingsDto, actor: AuthenticatedUser) {
    const actorUserId = this.parseBigInt(actor.id, 'ID người dùng không hợp lệ');
    const normalizedUpdates = this.normalizeUpdates(updateSystemSettingsDto.updates);

    const oldValues: Record<string, string | undefined> = {};
    const newValues: Record<string, string> = {};

    for (const update of normalizedUpdates) {
      oldValues[update.key] = process.env[update.key];
      newValues[update.key] = update.value;
      process.env[update.key] = update.value;
    }

    let persistedFile: string | null = null;
    if (updateSystemSettingsDto.persistToEnvFile) {
      persistedFile = await this.persistToEnvFile(normalizedUpdates);
    }

    await this.prismaService.auditLog.create({
      data: {
        actorUserId,
        resource: 'system_settings',
        action: 'system_settings.update_env',
        metadata: {
          keys: normalizedUpdates.map((item) => item.key),
          persistToEnvFile: Boolean(updateSystemSettingsDto.persistToEnvFile),
          persistedFile,
          oldValues: this.maskSensitiveMap(oldValues),
          newValues: this.maskSensitiveMap(newValues),
        },
      },
    });

    return {
      updatedKeys: normalizedUpdates.map((item) => item.key),
      persistedFile,
      settings: this.listSettings(),
    };
  }

  private normalizeUpdates(updates: SystemSettingUpdateItemDto[]) {
    const deduped = new Map<string, string>();

    for (const update of updates) {
      const key = update.key.trim().toUpperCase();
      const definition = this.definitionMap.get(key);

      if (!definition) {
        throw new BadRequestException(
          `Không hỗ trợ cập nhật key ${key}. Danh sách hợp lệ: ${SETTING_DEFINITIONS.map((item) => item.key).join(', ')}`,
        );
      }

      if (!definition.writable) {
        throw new BadRequestException(`Key ${key} không cho phép cập nhật`);
      }

      definition.validate(update.value);
      deduped.set(key, update.value);
    }

    return Array.from(deduped.entries()).map(([key, value]) => ({ key, value }));
  }

  private async persistToEnvFile(updates: Array<{ key: string; value: string }>): Promise<string> {
    const envFilePath = this.resolveEnvFilePath();

    let currentContent = '';
    try {
      await access(envFilePath);
      currentContent = await readFile(envFilePath, 'utf8');
    } catch {
      currentContent = '';
    }

    const lines = currentContent.length > 0 ? currentContent.split(/\r?\n/) : [];

    for (const update of updates) {
      const assignment = `${update.key}=${this.escapeEnvValue(update.value)}`;
      const index = lines.findIndex((line) => line.startsWith(`${update.key}=`));

      if (index >= 0) {
        lines[index] = assignment;
      } else {
        lines.push(assignment);
      }
    }

    const nextContent = `${lines.join('\n').replace(/\n*$/, '\n')}`;
    await writeFile(envFilePath, nextContent, 'utf8');
    return envFilePath;
  }

  private escapeEnvValue(value: string): string {
    if (value === '') {
      return '""';
    }

    if (/\s|#|=|"/.test(value)) {
      const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      return `"${escaped}"`;
    }

    return value;
  }

  private resolveEnvFilePath(): string {
    const configuredPath = process.env.ENV_SETTINGS_FILE?.trim();
    if (configuredPath) {
      return isAbsolute(configuredPath) ? configuredPath : resolve(process.cwd(), configuredPath);
    }

    return resolve(process.cwd(), '.env');
  }

  private parseBigInt(value: string, errorMessage: string): bigint {
    try {
      return BigInt(value);
    } catch {
      throw new BadRequestException(errorMessage);
    }
  }

  private maskSecret(value: string | undefined): string {
    if (!value) {
      return '';
    }

    if (value.length <= 4) {
      return '****';
    }

    return `${value.slice(0, 2)}****${value.slice(-2)}`;
  }

  private maskSensitiveMap(values: Record<string, string | undefined>) {
    return Object.fromEntries(
      Object.entries(values).map(([key, value]) => {
        const definition = this.definitionMap.get(key);
        if (!definition) {
          return [key, value ?? ''];
        }

        return [key, definition.isSecret ? this.maskSecret(value) : (value ?? '')];
      }),
    );
  }
}