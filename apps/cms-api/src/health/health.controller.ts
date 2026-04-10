import { Controller, Get, Req } from '@nestjs/common';
import { Request } from 'express';
import { buildSuccessResponse, resolveRequestId } from '../common/utils/request-meta.util';

@Controller('health')
export class HealthController {
  @Get()
  getHealth(@Req() request: Request) {
    return buildSuccessResponse(
      {
        status: 'ok',
        service: 'cms-api',
      },
      resolveRequestId(request),
    );
  }
}
