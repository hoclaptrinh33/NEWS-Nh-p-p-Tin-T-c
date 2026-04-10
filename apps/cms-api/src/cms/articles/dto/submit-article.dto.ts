import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SubmitArticleDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
