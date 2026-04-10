import {
  IsISO8601,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const TELEMETRY_SURFACES = [
  'home_highlight',
  'home_block',
  'search',
] as const;

export class TrackTelemetryEventDto {
  @IsInt()
  @Min(1)
  articleId!: number;

  @IsString()
  @IsIn(TELEMETRY_SURFACES)
  surface!: (typeof TELEMETRY_SURFACES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(30)
  slot?: string;

  @IsString()
  @MinLength(8)
  @MaxLength(120)
  sessionId!: string;

  @IsISO8601({ strict: true })
  occurredAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(12)
  locale?: string;
}
