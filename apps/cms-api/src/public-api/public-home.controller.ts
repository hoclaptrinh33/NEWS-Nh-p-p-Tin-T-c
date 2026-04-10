import { Controller, Get, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import { PublicApiService } from './public-api.service';
import { buildSuccessResponse, resolveRequestId } from '../common/utils/request-meta.util';

@Controller('public/home')
export class PublicHomeController {
  constructor(private readonly publicApiService: PublicApiService) {}

  @Get()
  async getHomeData(
    @Query('limitPerBlock') limitPerBlock: string,
    @Req() request: Request,
  ) {
    const limit = limitPerBlock ? parseInt(limitPerBlock, 10) : 8;
    const data = await this.publicApiService.getHomeData(limit);
    return buildSuccessResponse(data, resolveRequestId(request));
  }
}
