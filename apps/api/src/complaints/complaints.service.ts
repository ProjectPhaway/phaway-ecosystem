import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Complaint } from '../generated/prisma/client';
import { MailerService } from '../mailer/mailer.service';
import { PrismaService } from '../prisma/prisma.service';
import { addBusinessDays, complaintCode } from './complaint-dates';
import { CreateComplaintDto } from './dto/complaint.dto';

/** Plazo de respuesta en dias habiles. */
const RESPONSE_DAYS = 15;

@Injectable()
export class ComplaintsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
  ) {}

  async create(dto: CreateComplaintDto) {
    const { acceptsPrivacy: _accepted, ...data } = dto;
    void _accepted;
    const complaint = await this.prisma.complaint.create({
      data: {
        ...data,
        guardianName: dto.isMinor ? dto.guardianName : null,
        dueAt: addBusinessDays(new Date(), RESPONSE_DAYS),
      },
    });
    const view = this.view(complaint);
    const mail = {
      code: view.code,
      name: `${complaint.firstName} ${complaint.lastName}`,
      type: complaint.type,
      productDetail: complaint.productDetail,
      detail: complaint.detail,
      consumerRequest: complaint.consumerRequest,
      dueDate: complaint.dueAt.toLocaleDateString('es-PE', { timeZone: 'America/Lima' }),
    };
    await this.mailer.sendComplaint({ ...mail, to: complaint.email });
    const inbox = this.config.get<string>('COMPLAINTS_EMAIL');
    if (inbox) await this.mailer.sendComplaint({ ...mail, to: inbox });
    // Solo lo necesario: el endpoint es publico.
    return { code: view.code, dueAt: view.dueAt, createdAt: view.createdAt };
  }

  async list() {
    const rows = await this.prisma.complaint.findMany({ orderBy: { number: 'desc' }, take: 300 });
    return rows.map((c) => this.view(c));
  }

  async answer(id: string, response: string) {
    const res = await this.prisma.complaint.updateMany({
      where: { id, answeredAt: null },
      data: { response, answeredAt: new Date() },
    });
    const complaint = await this.prisma.complaint.findUnique({ where: { id } });
    if (!complaint) throw new NotFoundException('Reclamo no encontrado');
    if (res.count !== 1) throw new ConflictException('Este reclamo ya fue respondido');
    return this.view(complaint);
  }

  private view(c: Complaint) {
    return { ...c, code: complaintCode(c.number, c.createdAt) };
  }
}
