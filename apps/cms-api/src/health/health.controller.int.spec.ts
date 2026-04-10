/// <reference types="jest" />

import { INestApplication } from '@nestjs/common';
import { ExpressAdapter } from '@nestjs/platform-express';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { HealthModule } from './health.module';

describe('HealthController (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [HealthModule],
    }).compile();

    app = moduleRef.createNestApplication(new ExpressAdapter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health returns standardized success envelope', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .set('x-request-id', 'phase5-health-int')
      .expect(200);

    expect(response.body).toMatchObject({
      success: true,
      data: {
        status: 'ok',
        service: 'cms-api',
      },
      error: null,
      meta: {
        requestId: 'phase5-health-int',
      },
    });

    expect(typeof response.body.meta.serverTime).toBe('string');
    expect(response.body.meta.serverTime.length).toBeGreaterThan(0);
  });
});
