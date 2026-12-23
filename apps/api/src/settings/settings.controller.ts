import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { HomeVideo, SizeGuide } from '@phaway/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { UpdateHomeVideoDto } from './dto/home-video.dto';
import { UpdateSizeGuideDto } from './dto/size-guide.dto';
import { SettingsService } from './settings.service';

/** Lectura publica: guia de tallas (ficha de producto) y video del inicio. */
@ApiTags('ajustes publicos')
@Controller('settings')
export class PublicSettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get('size-guide')
  getSizeGuide(): Promise<SizeGuide> {
    return this.settings.getSizeGuide();
  }

  @Get('home-video')
  getHomeVideo(): Promise<HomeVideo> {
    return this.settings.getHomeVideo();
  }
}

/** Escritura de ajustes: solo el panel. */
@ApiTags('ajustes admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'marketing')
@Controller('admin/settings')
export class AdminSettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Put('size-guide')
  updateSizeGuide(@Body() dto: UpdateSizeGuideDto): Promise<SizeGuide> {
    return this.settings.setSizeGuide(dto.url);
  }

  @Put('home-video')
  updateHomeVideo(@Body() dto: UpdateHomeVideoDto): Promise<HomeVideo> {
    return this.settings.setHomeVideo(dto.url, dto.posterUrl ?? null);
  }
}
