import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import {
  buildSuccessResponse,
  resolveRequestId,
} from '../common/utils/request-meta.util';
import { TrackTelemetryEventDto } from './dto/track-telemetry-event.dto';
import { TelemetryService } from './telemetry.service';

@Controller({
  path: 'telemetry',
  version: '1',
})
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Post('impression')
  @HttpCode(200)
  async trackImpression(
    @Body() dto: TrackTelemetryEventDto,
    @Req() request: Request,
  ) {
    const data = await this.telemetryService.trackImpression(dto, request);
    return buildSuccessResponse(data, resolveRequestId(request));
  }

  @Post('click')
  @HttpCode(200)
  async trackClick(@Body() dto: TrackTelemetryEventDto, @Req() request: Request) {
    const data = await this.telemetryService.trackClick(dto, request);
    return buildSuccessResponse(data, resolveRequestId(request));
  }
}
