import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTeamDto } from './dto/team.dto';

@Injectable()
export class TeamsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.team.findMany({
      select: { id: true, name: true, logoUrl: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  create(dto: CreateTeamDto) {
    return this.prisma.team.create({ data: dto });
  }

  async remove(id: string) {
    const res = await this.prisma.team.deleteMany({ where: { id } });
    if (!res.count) throw new NotFoundException('Equipo no encontrado');
    return { deleted: true };
  }
}
