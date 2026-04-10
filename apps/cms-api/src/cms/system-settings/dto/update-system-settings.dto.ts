import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class SystemSettingUpdateItemDto {
  @IsString()
  @Matches(/^[A-Z][A-Z0-9_]{1,119}$/)
  key!: string;

  @IsString()
  @MaxLength(4000)
  value!: string;
}

export class UpdateSystemSettingsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => SystemSettingUpdateItemDto)
  updates!: SystemSettingUpdateItemDto[];

  @IsOptional()
  @IsBoolean()
  persistToEnvFile?: boolean;
}