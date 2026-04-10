import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ApproveArticleDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
