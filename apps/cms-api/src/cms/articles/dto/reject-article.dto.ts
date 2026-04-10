import { IsOptional, IsString, MaxLength } from 'class-validator';

export class RejectArticleDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}