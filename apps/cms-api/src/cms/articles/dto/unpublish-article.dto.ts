import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UnpublishArticleDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
