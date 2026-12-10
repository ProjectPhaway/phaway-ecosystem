import { PERU_DEPARTMENTS } from '@phaway/shared';
import { Transform } from 'class-transformer';
import { ArrayUnique, IsArray, IsIn, IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const DEPARTMENTS = [...PERU_DEPARTMENTS];

export class TeamDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  logoUrl?: string | null;

  @IsOptional()
  @IsUrl({ require_tld: false })
  photoUrl?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  city?: string | null;

  @IsOptional()
  @IsIn(DEPARTMENTS)
  department?: string | null;
}

export class CoverageDto {
  @IsArray()
  @ArrayUnique()
  @IsIn(DEPARTMENTS, { each: true })
  departments!: string[];
}
