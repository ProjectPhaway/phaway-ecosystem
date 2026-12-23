import { Injectable } from '@nestjs/common';
import type { HomeVideo, SizeGuide } from '@phaway/shared';
import { PrismaService } from '../prisma/prisma.service';

const SIZE_GUIDE_KEY = 'size-guide';
const HOME_VIDEO_KEY = 'home-video';

/** Ajustes globales de la tienda: la guia de tallas general y el video del inicio. */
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

  async getHomeVideo(): Promise<HomeVideo> {
    const row = await this.prisma.setting.findUnique({
      where: { key: HOME_VIDEO_KEY },
    });
    let data: { url?: string | null; posterUrl?: string | null } = {};
    try {
      data = row?.value ? (JSON.parse(row.value) as typeof data) : {};
    } catch {
      data = {};
    }
    return {
      url: data.url || null,
      posterUrl: data.url ? data.posterUrl || null : null,
      updatedAt: row?.updatedAt.toISOString() ?? null,
    };
  }

  async setHomeVideo(
    url: string | null,
    posterUrl: string | null,
  ): Promise<HomeVideo> {
    const value = url ? JSON.stringify({ url, posterUrl }) : '';
    await this.prisma.setting.upsert({
      where: { key: HOME_VIDEO_KEY },
      update: { value },
      create: { key: HOME_VIDEO_KEY, value },
    });
    return this.getHomeVideo();
  }
}
