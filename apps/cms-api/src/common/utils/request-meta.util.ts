import { randomUUID } from 'crypto';
import { Request } from 'express';

interface ResponseMeta {
  requestId: string;
  serverTime: string;
}

export interface SuccessResponse<T> {
  success: true;
  data: T;
  meta: ResponseMeta;
  error: null;
}

export function resolveRequestId(request: Request): string {
  const requestIdHeader = request.headers['x-request-id'];

  if (Array.isArray(requestIdHeader)) {
    return requestIdHeader[0] ?? randomUUID();
  }

  if (typeof requestIdHeader === 'string' && requestIdHeader.trim().length > 0) {
    return requestIdHeader;
  }

  return randomUUID();
}

export function buildSuccessResponse<T>(data: T, requestId: string): SuccessResponse<T> {
  return {
    success: true,
    data,
    meta: {
      requestId,
      serverTime: new Date().toISOString(),
    },
    error: null,
  };
}
