import { Controller, Get, Req } from '@nestjs/common';
import { Request } from 'express';
import { buildSuccessResponse, resolveRequestId } from '../common/utils/request-meta.util';
import { PublicApiService } from './public-api.service';

@Controller('public/widgets')
export class PublicWidgetsController {
  constructor(private readonly publicApiService: PublicApiService) {}

  @Get()
  async getWidgets(@Req() request: Request) {
    const data = await this.publicApiService.getWidgets();
    return buildSuccessResponse(data, resolveRequestId(request));
  }
}