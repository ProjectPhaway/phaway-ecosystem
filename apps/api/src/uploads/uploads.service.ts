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
import { join } from 'node:path';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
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

    const r2 = this.r2();
    if (r2) {
      try {
        await r2.client.send(
          new PutObjectCommand({
            Bucket: r2.bucket,
            Key: name,
            Body: file.buffer,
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
          'No se pudo guardar la imagen en el almacenamiento. Revisa la configuracion de R2.',
        );
      }
      return `${r2.publicUrl}/${name}`;
    }

    await mkdir(UPLOADS_DIR, { recursive: true });
    await writeFile(join(UPLOADS_DIR, name), file.buffer);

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
}
