import { Controller, Get, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import { buildSuccessResponse, resolveRequestId } from '../common/utils/request-meta.util';
import { PublicApiService } from './public-api.service';

@Controller('public/highlights')
export class PublicHighlightsController {
  constructor(private readonly publicApiService: PublicApiService) {}

  @Get()
  async getHighlights(@Query('limit') limitRaw: string, @Req() request: Request) {
    const parsedLimit = limitRaw ? Number.parseInt(limitRaw, 10) : NaN;
    const limit = Number.isNaN(parsedLimit) ? 7 : parsedLimit;
    const data = await this.publicApiService.getHighlights(limit);
    return buildSuccessResponse(data, resolveRequestId(request));
  }
}