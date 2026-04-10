import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { unlink } from 'fs/promises';
import * as path from 'path';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { PrismaService } from '../../prisma/prisma.service';
import { UploadMediaDto } from './dto/upload-media.dto';

type UploadFileInput = {
  path: string;
  filename: string;
  mimetype: string;
  size: number;
};

@Injectable()
export class MediaService {
  constructor(private readonly prismaService: PrismaService) {
    if (process.env.STORAGE_TYPE === 'CLOUDINARY') {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
      });
    }
  }

  async listMedia() {
    const mediaAssets = await this.prismaService.mediaAsset.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      take: 100,
    });

    return mediaAssets.map(
      (mediaAsset: {
        id: bigint;
        fileUrl: string;
        storage: 'LOCAL' | 'S3' | 'CLOUDINARY';
        mediaType: 'IMAGE' | 'VIDEO';
        mimeType: string;
        sizeBytes: number;
        folder: string | null;
        altText: string | null;
        caption: string | null;
        createdAt: Date;
      }) => this.buildMediaResponse(mediaAsset),
    );
  }

  async uploadMedia(file: UploadFileInput | undefined, uploadMediaDto: UploadMediaDto, user: AuthenticatedUser) {
    if (!file) {
      throw new BadRequestException('Thiếu tệp upload');
    }

    const uploadValidation = this.validateUpload(file.mimetype, file.size);
    const uploadedBy = this.parseBigInt(user.id, 'ID người dùng không hợp lệ');
    const storageMode = (process.env.STORAGE_TYPE as 'LOCAL' | 'CLOUDINARY') || 'LOCAL';

    let fileUrl: string;
    let storageKey: string;

    if (storageMode === 'CLOUDINARY') {
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        cloudinary.uploader.upload(
          file.path,
          {
            folder: `news-cms/${this.normalizeFolder(uploadMediaDto.folder) || 'media'}`,
            resource_type: uploadValidation.mediaType === 'IMAGE' ? 'image' : 'video',
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result!);
          },
        );
      });
      fileUrl = result.secure_url;
      storageKey = result.public_id;
    } else {
      storageKey = this.resolveStorageKey(file.path);
      fileUrl = `/uploads/media/${storageKey}`;
    }

    const mediaAsset = await this.prismaService.mediaAsset.create({
      data: {
        uploadedBy,
        fileUrl,
        storageKey,
        storage: storageMode as any,
        mediaType: uploadValidation.mediaType,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        folder: this.normalizeFolder(uploadMediaDto.folder),
        altText: this.normalizeNullableText(uploadMediaDto.altText),
        caption: this.normalizeNullableText(uploadMediaDto.caption),
      },
    });

    return this.buildMediaResponse(mediaAsset);
  }

  async deleteMedia(mediaIdRaw: string) {
    const mediaId = this.parseBigInt(mediaIdRaw, 'ID media không hợp lệ');

    const mediaAsset = await this.prismaService.mediaAsset.findUnique({
      where: {
        id: mediaId,
      },
      select: {
        id: true,
        storage: true,
        storageKey: true,
      },
    });

    if (!mediaAsset) {
      throw new NotFoundException('Không tìm thấy media');
    }

    const attachedArticleCount = await this.prismaService.articleMedia.count({
      where: {
        mediaAssetId: mediaAsset.id,
      },
    });

    if (attachedArticleCount > 0) {
      throw new ConflictException('Không thể xóa media đang được gắn với bài viết');
    }

    await this.prismaService.mediaAsset.delete({
      where: {
        id: mediaAsset.id,
      },
    });

    if (mediaAsset.storage === 'LOCAL') {
      await this.tryDeleteLocalFile(mediaAsset.storageKey);
    } else if ((mediaAsset.storage as string) === 'CLOUDINARY') {
      await cloudinary.uploader.destroy(mediaAsset.storageKey);
    }

    return {
      id: mediaAsset.id.toString(),
      deleted: true,
    };
  }

  private parseBigInt(value: string, errorMessage: string): bigint {
    try {
      return BigInt(value);
    } catch {
      throw new BadRequestException(errorMessage);
    }
  }

  private validateUpload(mimeType: string, size: number): { mediaType: 'IMAGE' | 'VIDEO' } {
    const imageMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    const videoMimeTypes = new Set(['video/mp4', 'video/webm']);

    if (imageMimeTypes.has(mimeType)) {
      if (size > 5 * 1024 * 1024) {
        throw new BadRequestException('Kích thước ảnh không được vượt quá 5MB');
      }

      return {
        mediaType: 'IMAGE',
      };
    }

    if (videoMimeTypes.has(mimeType)) {
      if (size > 50 * 1024 * 1024) {
        throw new BadRequestException('Kích thước video không được vượt quá 50MB');
      }

      return {
        mediaType: 'VIDEO',
      };
    }

    throw new BadRequestException('Định dạng media không được hỗ trợ');
  }

  private resolveStorageKey(absoluteFilePath: string): string {
    const uploadRoot = path.resolve(this.resolveUploadRootDir());
    const filePath = path.resolve(absoluteFilePath);
    const relativePath = path.relative(uploadRoot, filePath).replace(/\\/g, '/');

    if (!relativePath || relativePath.startsWith('..')) {
      return path.basename(filePath);
    }

    return relativePath;
  }

  private normalizeFolder(folderRaw?: string): string | null {
    if (!folderRaw) {
      return null;
    }

    const normalized = folderRaw.trim().replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\/+|\/+$/g, '');
    if (!normalized) {
      return null;
    }

    return normalized.slice(0, 80);
  }

  private normalizeNullableText(valueRaw?: string): string | null {
    if (!valueRaw) {
      return null;
    }

    const normalized = valueRaw.trim();
    if (!normalized) {
      return null;
    }

    return normalized;
  }

  private async tryDeleteLocalFile(storageKey: string): Promise<void> {
    const localFilePath = path.join(this.resolveUploadRootDir(), storageKey);

    try {
      await unlink(localFilePath);
    } catch {
      // Ignore storage cleanup errors to keep DB deletion idempotent.
    }
  }

  private resolveUploadRootDir(): string {
    return process.env.MEDIA_UPLOAD_DIR?.trim() || path.join(process.cwd(), 'uploads', 'media');
  }

  private buildMediaResponse(mediaAsset: {
    id: bigint;
    fileUrl: string;
    storage: 'LOCAL' | 'S3' | 'CLOUDINARY';
    mediaType: 'IMAGE' | 'VIDEO';
    mimeType: string;
    sizeBytes: number;
    folder: string | null;
    altText: string | null;
    caption: string | null;
    createdAt: Date;
  }) {
    return {
      id: mediaAsset.id.toString(),
      fileUrl: mediaAsset.fileUrl,
      storage: mediaAsset.storage.toLowerCase(),
      mediaType: mediaAsset.mediaType.toLowerCase(),
      mimeType: mediaAsset.mimeType,
      sizeBytes: mediaAsset.sizeBytes,
      folder: mediaAsset.folder,
      altText: mediaAsset.altText,
      caption: mediaAsset.caption,
      createdAt: mediaAsset.createdAt.toISOString(),
    };
  }
}
