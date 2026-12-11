import { Controller, Get, Header } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

const SITE = 'https://www.phawaysport.com';
const PAGES = ['/', '/catalogo', '/personalizados', '/liquidacion', '/contacto', '/libro-de-reclamaciones'];

/**
 * Mapa del sitio para buscadores. Vercel reenvia /sitemap.xml del dominio a esta ruta,
 * asi incluye los productos activos sin tener que regenerarlo a mano.
 */
@ApiExcludeController()
@Controller()
export class SitemapController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('sitemap.xml')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=3600')
  async sitemap(): Promise<string> {
    const products = await this.prisma.product.findMany({
      where: { isActive: true },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    });
    const urls = [
      ...PAGES.map((path) => `  <url><loc>${SITE}${path}</loc></url>`),
      ...products.map(
        (p) =>
          `  <url><loc>${SITE}/producto/${encodeURIComponent(p.slug)}</loc><lastmod>${p.updatedAt.toISOString().slice(0, 10)}</lastmod></url>`,
      ),
    ];
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  }
}
