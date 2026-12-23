import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** Limite de proteccion: el panel ya comprime el video en el navegador (~5-8 MB). */
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024;
export const ALLOWED_VIDEO_TYPES: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

/** Carpeta local de imagenes (desarrollo). Servida en /uploads por main.ts. */
export const UPLOADS_DIR = join(process.cwd(), 'uploads');

/**
 * Guarda imagenes y devuelve su URL publica.
 * Con las variables R2_* completas sube a Cloudflare R2 (persistente); si no, usa disco
 * local (solo desarrollo: en Render el disco se borra en cada deploy).
 */
@Injectable()
export class UploadsService {
  private readonly log = new Logger(UploadsService.name);

  constructor(private readonly config: ConfigService) {}

  async saveImage(file: Express.Multer.File): Promise<string> {
    // El tipo real sale del contenido, no del nombre: fotos bajadas de Facebook o WhatsApp
    // suelen llamarse .png siendo JPG por dentro.
    const mime = this.detectImageType(file.buffer);
    if (!mime) {
      throw new BadRequestException('El archivo no es una imagen valida');
    }
    const name = `${randomUUID()}.${ALLOWED_IMAGE_TYPES[mime]}`;
    return this.store(file.buffer, name, mime, 'la imagen');
  }

  /** Guarda un video MP4 o WEBM (ya comprimido por el panel) y devuelve su URL publica. */
  async saveVideo(file: Express.Multer.File): Promise<string> {
    const mime = this.detectVideoType(file.buffer);
    if (!mime) {
      throw new BadRequestException(
        'El archivo no es un video MP4 o WEBM valido',
      );
    }
    const name = `videos/${randomUUID()}.${ALLOWED_VIDEO_TYPES[mime]}`;
    return this.store(file.buffer, name, mime, 'el video');
  }

  /** Sube a R2 si esta configurado; si no, guarda en disco local. */
  private async store(
    body: Buffer,
    name: string,
    mime: string,
    label: string,
  ): Promise<string> {
    const r2 = this.r2();
    if (r2) {
      try {
        await r2.client.send(
          new PutObjectCommand({
            Bucket: r2.bucket,
            Key: name,
            Body: body,
            ContentType: mime,
            CacheControl: 'public, max-age=31536000, immutable',
          }),
        );
      } catch (e) {
        const err = e as {
          name?: string;
          message?: string;
          $metadata?: { httpStatusCode?: number };
        };
        this.log.error(
          `R2 rechazo la subida: ${err.name ?? 'Error'} (${err.$metadata?.httpStatusCode ?? 's/c'}) ${err.message ?? ''}`,
        );
        throw new BadGatewayException(
          `No se pudo guardar ${label} en el almacenamiento. Revisa la configuracion de R2.`,
        );
      }
      return `${r2.publicUrl}/${name}`;
    }

    const path = join(UPLOADS_DIR, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);

    const base = this.config.get<string>(
      'PUBLIC_API_URL',
      `http://localhost:${this.config.get('PORT', 3000)}`,
    );
    return `${base.replace(/\/$/, '')}/uploads/${name}`;
  }

  private r2Cache?: {
    client: S3Client;
    bucket: string;
    publicUrl: string;
  } | null;

  /** Cliente R2 si estan todas las variables R2_*; null => se usa disco local. */
  private r2() {
    if (this.r2Cache !== undefined) return this.r2Cache;
    // Valores pegados en paneles suelen traer espacios o saltos de linea al final.
    const env = (key: string) =>
      this.config.get<string>(key)?.trim().replace(/^"|"$/g, '');
    const accountId = env('R2_ACCOUNT_ID');
    const accessKeyId = env('R2_ACCESS_KEY_ID');
    const secretAccessKey = env('R2_SECRET_ACCESS_KEY');
    const bucket = env('R2_BUCKET');
    const publicUrl = env('R2_PUBLIC_URL');
    this.r2Cache =
      accountId && accessKeyId && secretAccessKey && bucket && publicUrl
        ? {
            client: new S3Client({
              region: 'auto',
              endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
              credentials: { accessKeyId, secretAccessKey },
              // R2 no acepta todos los checksums que el SDK agrega por defecto.
              requestChecksumCalculation: 'WHEN_REQUIRED',
              responseChecksumValidation: 'WHEN_REQUIRED',
            }),
            bucket,
            publicUrl: publicUrl.replace(/\/$/, ''),
          }
        : null;
    return this.r2Cache;
  }

  /** Tipo MIME segun los primeros bytes (firma) del archivo, no segun el nombre que manda el navegador. Null si no es JPG, PNG ni WEBP. */
  private detectImageType(
    buf: Buffer,
  ): keyof typeof ALLOWED_IMAGE_TYPES | null {
    if (buf.length < 12) return null;
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)
      return 'image/jpeg';
    if (
      buf
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    )
      return 'image/png';
    if (
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP'
    )
      return 'image/webp';
    return null;
  }

  /**
   * MP4 (caja `ftyp` en el byte 4, sin la marca QuickTime `qt  ` que Chrome no siempre reproduce)
   * o WEBM (firma EBML). Null en cualquier otro caso.
   */
  private detectVideoType(
    buf: Buffer,
  ): keyof typeof ALLOWED_VIDEO_TYPES | null {
    if (buf.length < 12) return null;
    if (buf.toString('ascii', 4, 8) === 'ftyp')
      return buf.toString('ascii', 8, 12) === 'qt  ' ? null : 'video/mp4';
    if (buf.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])))
      return 'video/webm';
    return null;
  }
}
