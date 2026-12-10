import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Texto obligatorio, recortado y con largo maximo. */
const Text = (max: number) =>
  applyDecorators(Transform(trim), IsString(), IsNotEmpty(), MaxLength(max));

const OptionalText = (max: number) =>
  applyDecorators(Transform(trim), IsOptional(), IsString(), MaxLength(max));

export class CreateComplaintDto {
  @IsIn(['reclamo', 'queja'])
  type!: 'reclamo' | 'queja';

  @Text(80) firstName!: string;
  @Text(80) lastName!: string;
  @OptionalText(80) secondLastName?: string;

  @IsIn(['DNI', 'CE', 'Pasaporte', 'Otros'])
  documentType!: string;

  @Transform(trim)
  @Matches(/^[A-Za-z0-9-]{6,20}$/, { message: 'Numero de documento no valido' })
  documentNumber!: string;

  @Transform(trim)
  @Matches(/^\+?[\d\s-]{6,20}$/, { message: 'Celular no valido' })
  phone!: string;

  @Transform(trim)
  @IsEmail({}, { message: 'Correo no valido' })
  @MaxLength(160)
  email!: string;

  @Text(60) department!: string;
  @Text(60) province!: string;
  @Text(60) district!: string;
  @Text(200) address!: string;
  @OptionalText(200) addressReference?: string;

  @IsIn(['correo', 'whatsapp'])
  responseChannel!: string;

  @IsBoolean()
  isMinor!: boolean;

  @ValidateIf((o: CreateComplaintDto) => o.isMinor || !!o.guardianName)
  @Text(160)
  guardianName?: string;

  @Text(80) purchaseChannel!: string;
  @OptionalText(40) orderNumber?: string;

  @Matches(/^\d{1,8}(\.\d{1,2})?$/, { message: 'Monto no valido' })
  claimedAmount!: string;

  @Text(500) productDetail!: string;
  @Text(120) reason!: string;
  @Text(120) subReason!: string;
  @Text(2000) detail!: string;
  @Text(1000) consumerRequest!: string;

  @Equals(true, { message: 'Debes aceptar el tratamiento de tus datos' })
  acceptsPrivacy!: boolean;
}

export class AnswerComplaintDto {
  @Text(3000) response!: string;
}
