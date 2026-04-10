import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

const USER_STATUSES = ['ACTIVE', 'SUSPENDED', 'INACTIVE'] as const;

export class UpdateUserStatusDto {
  @IsIn(USER_STATUSES)
  status!: (typeof USER_STATUSES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}