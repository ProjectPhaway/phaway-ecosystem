import { IsOptional, IsString, IsUrl, MaxLength, ValidateIf } from 'class-validator';

export class UpdateHomeVideoDto {
  /** URL publica del video (devuelta por /admin/uploads/video). `null` quita el video. */
  @ValidateIf((_, value) => value !== null)
  @IsOptional()
  @IsString()
  @IsUrl({ require_tld: false })
  @MaxLength(1024)
  url!: string | null;

  /** URL de la imagen de portada (devuelta por /admin/uploads). */
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsOptional()
  @IsString()
  @IsUrl({ require_tld: false })
  @MaxLength(1024)
  posterUrl?: string | null;
}
