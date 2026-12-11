import type { TeamDto } from '@phaway/shared';
import { MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/** Cada cuanto pasa sola a la siguiente foto. */
const AUTOPLAY_MS = 4500;
/** Distancia minima (px) de un deslizamiento con el dedo para cambiar de foto. */
const SWIPE_PX = 40;
/** Fotos visibles a cada lado de la central. */
const SIDE_VISIBLE = 2;

/** Posicion relativa a la foto activa, la mas corta en un circulo (…-2, -1, 0, 1, 2…). */
function offsetOf(i: number, active: number, n: number) {
  let d = (i - active) % n;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
}

/**
 * Carrusel en abanico: la foto del centro grande y resaltada, las de los lados
 * mas chicas y apagadas. Avanza solo, se pausa al pasar el mouse o tocar,
 * se desliza con el dedo, con las flechas del teclado, con clic en una foto
 * lateral o con los puntos. Sin flechas en pantalla (guia de diseno Phaway).
 */
export function PhotoCoverflow({ teams }: { teams: TeamDto[] }) {
  const n = teams.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const startX = useRef<number | null>(null);
  const go = (delta: number) => setActive((a) => (a + delta + n) % n);

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setActive((a) => (a + 1) % n), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [paused, n]);

  return (
    <div
      role="region"
      aria-roledescription="carrusel"
      aria-label="Fotos de equipos que visten Phaway"
      tabIndex={0}
      className="outline-none focus-visible:ring-2 focus-visible:ring-spark"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
      onPointerDown={(e) => {
        startX.current = e.clientX;
        setPaused(true);
      }}
      onPointerUp={(e) => {
        const dx = startX.current === null ? 0 : e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) >= SWIPE_PX) go(dx < 0 ? 1 : -1);
        if (e.pointerType !== 'mouse') setPaused(false);
      }}
    >
      {/* Todas las fotos ocupan la misma celda del grid: la altura la da la mas alta, sin medidas fijas. */}
      <ul className="grid touch-pan-y select-none overflow-hidden py-10">
        {teams.map((t, i) => {
          const d = offsetOf(i, active, n);
          const isActive = d === 0;
          const hidden = Math.abs(d) > SIDE_VISIBLE;
          return (
            <li
              key={t.id}
              aria-hidden={!isActive}
              onClick={() => !isActive && setActive(i)}
              className={`w-[min(78vw,34rem)] justify-self-center transition-[transform,opacity,filter] duration-500 ease-out [grid-area:1/1] motion-reduce:transition-none ${
                isActive ? '' : 'cursor-pointer'
              } ${hidden ? 'pointer-events-none' : ''}`}
              style={{
                transform: `translateX(${d * 68}%) scale(${1 - Math.min(Math.abs(d), SIDE_VISIBLE + 1) * 0.16})`,
                zIndex: 10 - Math.abs(d),
                opacity: hidden ? 0 : 1,
                filter: isActive ? 'none' : `brightness(${Math.abs(d) === 1 ? 0.45 : 0.3}) saturate(0.7)`,
              }}
            >
              <figure
                className={`border bg-ink p-3 transition-shadow duration-500 ${
                  isActive ? 'border-spark shadow-[0_0_60px_-10px] shadow-spark/70' : 'border-paper/15'
                }`}
              >
                <img
                  src={t.photoUrl!}
                  alt={`Equipo ${t.name} con uniforme Phaway`}
                  loading="lazy"
                  draggable={false}
                  className="aspect-[4/3] w-full object-cover"
                />
                <figcaption className={`px-1 pb-1 pt-4 text-center transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-0'}`}>
                  <span className="block text-lg font-bold md:text-xl">{t.name}</span>
                  {(t.city || t.department) && (
                    <span className="mt-1 flex items-center justify-center gap-1.5 text-sm text-paper/70">
                      <MapPin aria-hidden="true" className="size-4" />
                      {[...new Set([t.city, t.department].filter(Boolean))].join(', ')}
                    </span>
                  )}
                </figcaption>
              </figure>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 flex justify-center gap-2">
        {teams.map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`Ver ${t.name}`}
            aria-current={i === active || undefined}
            className={`h-1.5 rounded-full transition-all duration-300 ${i === active ? 'w-8 bg-spark' : 'w-3 bg-paper/30 hover:bg-paper/60'}`}
          />
        ))}
      </div>
    </div>
  );
}
