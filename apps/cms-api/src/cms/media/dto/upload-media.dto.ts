import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class UploadMediaDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Matches(/^(?!.*\.\.)(?!\/)(?!.*\/\/)[a-zA-Z0-9_\/-]+$/, {
    message: 'Thư mục media không hợp lệ',
  })
  folder?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  altText?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  caption?: string;
}
