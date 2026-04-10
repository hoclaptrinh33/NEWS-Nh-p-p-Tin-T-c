import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { TrackTelemetryEventDto } from './dto/track-telemetry-event.dto';

type TelemetryEventType = 'IMPRESSION' | 'CLICK';

@Injectable()
export class TelemetryService {
  private readonly logger = new Logger(TelemetryService.name);

  constructor(private readonly prismaService: PrismaService) {}

  trackImpression(dto: TrackTelemetryEventDto, request: Request) {
    return this.trackEvent('IMPRESSION', dto, request);
  }

  trackClick(dto: TrackTelemetryEventDto, request: Request) {
    return this.trackEvent('CLICK', dto, request);
  }

  private async trackEvent(
    eventType: TelemetryEventType,
    dto: TrackTelemetryEventDto,
    request: Request,
  ) {
    const articleId = BigInt(dto.articleId);
    const article = await this.prismaService.article.findUnique({
      where: { id: articleId },
      select: { id: true },
    });

    if (!article) {
      throw new NotFoundException('Không tìm thấy bài viết để ghi nhận telemetry');
    }

    const occurredAt = new Date(dto.occurredAt);
    if (Number.isNaN(occurredAt.getTime())) {
      throw new BadRequestException('Thời điểm telemetry không hợp lệ');
    }

    const maxFutureDelta = 5 * 60 * 1000;
    if (occurredAt.getTime() - Date.now() > maxFutureDelta) {
      throw new BadRequestException('Thời điểm telemetry không được lớn hơn hiện tại');
    }

    const clientIp = this.resolveClientIp(request);
    const telemetryEvent = await (
      this.prismaService as unknown as {
        telemetryEvent: {
          create: (args: unknown) => Promise<{
            id: bigint;
            articleId: bigint;
            eventType: TelemetryEventType;
            surface: string;
            slot: string | null;
            occurredAt: Date;
          }>;
        };
      }
    ).telemetryEvent.create({
      data: {
        articleId,
        eventType,
        surface: dto.surface,
        slot: dto.slot,
        sessionId: dto.sessionId,
        locale: dto.locale ?? 'vi-VN',
        ipHash: this.hashIp(clientIp),
        occurredAt,
      },
      select: {
        id: true,
        articleId: true,
        eventType: true,
        surface: true,
        slot: true,
        occurredAt: true,
      },
    });

    this.logger.debug(
      `Telemetry ${eventType} duoc ghi cho bai viet ${telemetryEvent.articleId.toString()}`,
    );

    return {
      telemetryId: telemetryEvent.id.toString(),
      articleId: telemetryEvent.articleId.toString(),
      eventType: telemetryEvent.eventType,
      surface: telemetryEvent.surface,
      slot: telemetryEvent.slot,
      occurredAt: telemetryEvent.occurredAt.toISOString(),
    };
  }

  private resolveClientIp(request: Request): string | undefined {
    const forwardedFor = request.headers['x-forwarded-for'];
    if (typeof forwardedFor === 'string' && forwardedFor.length > 0) {
      return forwardedFor.split(',')[0].trim();
    }

    return request.ip;
  }

  private hashIp(input: string | undefined): string | null {
    if (!input) {
      return null;
    }

    const salt = process.env.TELEMETRY_IP_SALT ?? '';
    return createHash('sha256').update(`${salt}:${input}`).digest('hex');
  }
}
