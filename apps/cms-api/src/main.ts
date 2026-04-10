import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, new ExpressAdapter());

  app.setGlobalPrefix('v1');
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const normalizeOrigin = (origin: string): string => origin.trim().replace(/\/+$/, '');

  const configuredOrigins = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map(normalizeOrigin)
    .filter((origin) => origin.length > 0);

  const localDevOrigins = ['http://localhost:3000', 'http://localhost:3010'].map(normalizeOrigin);

  const allowedOrigins = Array.from(
    new Set([
      ...configuredOrigins,
      ...(process.env.APP_ENV === 'production' ? [] : localDevOrigins),
    ]),
  );

  app.enableCors({
    origin: (
      requestOrigin: string | undefined,
      callback: (error: Error | null, allow: boolean) => void,
    ) => {
      if (!requestOrigin) {
        callback(null, true);
        return;
      }

      const normalizedRequestOrigin = normalizeOrigin(requestOrigin);
      const isAllowed = allowedOrigins.includes(normalizedRequestOrigin);

      callback(isAllowed ? null : new Error(`Origin ${requestOrigin} is not allowed by CORS`), isAllowed);
    },
    credentials: true,
  });

  const port = Number(process.env.APP_PORT ?? 38789);
  await app.listen(port);
}

void bootstrap();
