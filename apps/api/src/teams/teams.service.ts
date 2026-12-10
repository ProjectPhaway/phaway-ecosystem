import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TeamDto } from './dto/team.dto';

const COVERAGE_KEY = 'coverage';
const SELECT = { id: true, name: true, logoUrl: true, photoUrl: true, city: true, department: true };

@Injectable()
export class TeamsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.team.findMany({ select: SELECT, orderBy: { createdAt: 'asc' } });
  }

  create(dto: TeamDto) {
    return this.prisma.team.create({ data: this.fields(dto), select: SELECT });
  }

  async update(id: string, dto: TeamDto) {
    const data = this.fields(dto);
    const res = await this.prisma.team.updateMany({ where: { id }, data });
    if (!res.count) throw new NotFoundException('Equipo no encontrado');
    return { id, ...data };
  }

  async remove(id: string) {
    const res = await this.prisma.team.deleteMany({ where: { id } });
    if (!res.count) throw new NotFoundException('Equipo no encontrado');
    return { deleted: true };
  }

  /** Departamentos marcados en el panel (adicionales a los de cada equipo). */
  async getCoverage() {
    const row = await this.prisma.setting.findUnique({ where: { key: COVERAGE_KEY } });
    return { departments: row?.value ? (JSON.parse(row.value) as string[]) : [] };
  }

  async setCoverage(departments: string[]) {
    const value = JSON.stringify(departments);
    await this.prisma.setting.upsert({
      where: { key: COVERAGE_KEY },
      update: { value },
      create: { key: COVERAGE_KEY, value },
    });
    return { departments };
  }

  private fields(dto: TeamDto) {
    if (!dto.logoUrl && !dto.photoUrl) {
      throw new BadRequestException('Sube la insignia o una foto del equipo');
    }
    return {
      name: dto.name,
      logoUrl: dto.logoUrl || null,
      photoUrl: dto.photoUrl || null,
      city: dto.city || null,
      department: dto.department || null,
    };
  }
}
