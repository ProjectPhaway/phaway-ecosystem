import { Injectable } from '@nestjs/common';
import type { SizeGuide } from '@phaway/shared';
import { PrismaService } from '../prisma/prisma.service';

const SIZE_GUIDE_KEY = 'size-guide';

/** Ajustes globales de la tienda. Hoy: la guia de tallas general. */
@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSizeGuide(): Promise<SizeGuide> {
    const row = await this.prisma.setting.findUnique({ where: { key: SIZE_GUIDE_KEY } });
    return { url: row?.value || null, updatedAt: row?.updatedAt.toISOString() ?? null };
  }

  async setSizeGuide(url: string | null): Promise<SizeGuide> {
    const value = url ?? '';
    await this.prisma.setting.upsert({
      where: { key: SIZE_GUIDE_KEY },
      update: { value },
      create: { key: SIZE_GUIDE_KEY, value },
    });
    return this.getSizeGuide();
  }
}
