import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import * as path from 'path';
import { Request } from 'express';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { RequirePermission } from '../../auth/decorators/require-permission.decorator';
import { CsrfGuard } from '../../auth/guards/csrf.guard';
import { JwtCookieAuthGuard } from '../../auth/guards/jwt-cookie-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { buildSuccessResponse, resolveRequestId } from '../../common/utils/request-meta.util';
import { UploadMediaDto } from './dto/upload-media.dto';
import { MediaService } from './media.service';

const MAX_UPLOAD_SIZE_BYTES = 50 * 1024 * 1024;
type DestinationCallback = (error: Error | null, destination: string) => void;
type FilenameCallback = (error: Error | null, filename: string) => void;

@Controller('cms/media')
@UseGuards(JwtCookieAuthGuard, CsrfGuard, PermissionsGuard)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  @RequirePermission('media.upload')
  async listMedia(@Req() request: Request) {
    const mediaAssets = await this.mediaService.listMedia();
    return buildSuccessResponse(mediaAssets, resolveRequestId(request));
  }

  @Post()
  @RequirePermission('media.upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req: Request, _file: Express.Multer.File, callback: DestinationCallback) => {
          const folderRaw = (req.body as { folder?: string } | undefined)?.folder;
          const targetDir = resolveTargetUploadDir(folderRaw);
          ensureDirectory(targetDir);
          callback(null, targetDir);
        },
        filename: (_req: Request, file: Express.Multer.File, callback: FilenameCallback) => {
          const extension = path.extname(file.originalname).toLowerCase();
          callback(null, `${Date.now()}-${randomUUID()}${extension}`);
        },
      }),
      limits: {
        fileSize: MAX_UPLOAD_SIZE_BYTES,
      },
    }),
  )
  async uploadMedia(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() uploadMediaDto: UploadMediaDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const mediaAsset = await this.mediaService.uploadMedia(file, uploadMediaDto, user);
    return buildSuccessResponse(mediaAsset, resolveRequestId(request));
  }

  @Delete(':id')
  @RequirePermission('media.delete')
  async deleteMedia(@Param('id') mediaId: string, @Req() request: Request) {
    const result = await this.mediaService.deleteMedia(mediaId);
    return buildSuccessResponse(result, resolveRequestId(request));
  }
}

function resolveUploadRootDir(): string {
  return process.env.MEDIA_UPLOAD_DIR?.trim() || path.join(process.cwd(), 'uploads', 'media');
}

function ensureDirectory(targetPath: string): void {
  if (!existsSync(targetPath)) {
    mkdirSync(targetPath, { recursive: true });
  }
}

function resolveTargetUploadDir(folderRaw?: string): string {
  const uploadRootDir = resolveUploadRootDir();
  const normalizedFolder = normalizeFolderPath(folderRaw);

  if (!normalizedFolder) {
    return uploadRootDir;
  }

  return path.join(uploadRootDir, normalizedFolder);
}

function normalizeFolderPath(folderRaw?: string): string | null {
  if (!folderRaw) {
    return null;
  }

  const normalized = folderRaw.trim().replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\/+|\/+$/g, '');
  if (!normalized) {
    return null;
  }

  if (normalized.includes('..')) {
    return null;
  }

  return normalized.slice(0, 80);
}
