import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import {
  ALLOWED_IMAGE_TYPES,
  ALLOWED_VIDEO_TYPES,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  UploadsService,
} from './uploads.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'marketing')
@ApiTags('uploads')
@Controller('admin/uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  /** multipart/form-data con el campo `file`. Devuelve { url }. */
  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
      fileFilter: (_req, file, cb) => {
        if (ALLOWED_IMAGE_TYPES[file.mimetype]) cb(null, true);
        else
          cb(new BadRequestException('Solo imagenes JPG, PNG o WEBP'), false);
      },
    }),
  )
  async upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Falta el archivo (campo "file")');
    return { url: await this.uploads.saveImage(file) };
  }

  /** Video de portada (MP4/WEBM). multipart/form-data con el campo `file`. Devuelve { url }. */
  @Post('video')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_VIDEO_BYTES, files: 1 },
      fileFilter: (_req, file, cb) => {
        if (ALLOWED_VIDEO_TYPES[file.mimetype]) cb(null, true);
        else cb(new BadRequestException('Solo videos MP4 o WEBM'), false);
      },
    }),
  )
  async uploadVideo(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Falta el archivo (campo "file")');
    return { url: await this.uploads.saveVideo(file) };
  }
}
