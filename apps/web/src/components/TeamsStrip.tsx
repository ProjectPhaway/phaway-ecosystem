import type { TeamDto } from '@phaway/shared';
import { MapPin } from 'lucide-react';
import { useCoverage, useTeams } from '../lib/queries';

/** Desde cuantas insignias la cinta se mueve sola; con menos se muestran fijas y centradas. */
const MARQUEE_FROM = 4;
/** Insignias minimas por vuelta para cubrir pantallas anchas (~208 px cada una) sin dejar huecos. */
const MIN_PER_LOOP = 10;

export function TeamsStrip() {
  const { data } = useTeams();
  const teams = data?.filter((t) => t.logoUrl);
  if (!teams?.length) return null;
  const moving = teams.length >= MARQUEE_FROM;
  // Con pocas insignias se repiten hasta llenar el ancho; la animacion recorre una vuelta (-50%).
  const loop = Array.from({ length: Math.ceil(MIN_PER_LOOP / teams.length) }, () => teams).flat();

  return (
    <section className="overflow-hidden border-b border-line bg-paper py-16" aria-labelledby="teams-title">
      <div className="mx-auto max-w-[90rem] px-4 sm:px-8">
        <h2 id="teams-title" className="display text-4xl md:text-5xl">Equipos que visten Phaway</h2>
      </div>
      {moving ? (
        <div className="teams-marquee mt-10">
          <div className="teams-track" style={{ animationDuration: `${loop.length * 4}s` }}>
            <Logos teams={loop} />
            <Logos teams={loop} copy />
          </div>
        </div>
      ) : (
        <div className="mx-auto mt-10 max-w-[90rem] px-4 sm:px-8">
          <Logos teams={teams} wrap />
        </div>
      )}
    </section>
  );
}

function Logos({ teams, copy, wrap }: { teams: TeamDto[]; copy?: boolean; wrap?: boolean }) {
  // Las repeticiones (para llenar la cinta) se ocultan a lectores de pantalla.
  const unique = new Set(teams.map((t) => t.id)).size;
  return (
    <ul aria-hidden={copy} className={`flex items-start ${wrap ? 'flex-wrap justify-center gap-y-8' : 'teams-list shrink-0'}`}>
      {teams.map((t, i) => (
        <li key={`${t.id}-${i}`} aria-hidden={i >= unique || undefined} className="flex w-40 shrink-0 flex-col items-center gap-3 px-3 text-center sm:w-52">
          <img src={t.logoUrl!} alt="" loading="lazy" className="size-28 object-contain transition-transform duration-300 hover:scale-110 sm:size-36" />
          <span className="text-sm font-semibold text-graphite">{t.name}</span>
        </li>
      ))}
    </ul>
  );
}

/** Fotos de equipos vestidos por Phaway y departamentos donde ha llegado. */
export function DressedTeams() {
  const teams = useTeams();
  const coverage = useCoverage();
  const photos = teams.data?.filter((t) => t.photoUrl) ?? [];
  const departments = [
    ...new Set([
      ...(coverage.data?.departments ?? []),
      ...(teams.data?.flatMap((t) => (t.department ? [t.department] : [])) ?? []),
    ]),
  ].sort((a, b) => a.localeCompare(b, 'es'));
  if (!photos.length && !departments.length) return null;

  return (
    <section className="water-dark relative overflow-hidden py-16 md:py-20" aria-labelledby="dressed-title">
      <div className="relative mx-auto max-w-[90rem] px-4 sm:px-8">
        <h2 id="dressed-title" className="display text-4xl md:text-6xl">A quiénes vestimos</h2>
        <p className="mt-3 max-w-xl text-paper/70">Equipos de todo el país que ya salen a la cancha con Phaway.</p>

        {photos.length > 0 && (
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((t) => (
              <li key={t.id}>
                <figure>
                  <img src={t.photoUrl!} alt={`Equipo ${t.name} con uniforme Phaway`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  <figcaption className="mt-3">
                    <span className="block text-lg font-bold">{t.name}</span>
                    {(t.city || t.department) && (
                      <span className="flex items-center gap-1.5 text-sm text-paper/70">
                        <MapPin aria-hidden="true" className="size-4" />
                        {[...new Set([t.city, t.department].filter(Boolean))].join(', ')}
                      </span>
                    )}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        )}

        {departments.length > 0 && (
          <div className="mt-12 border border-paper/20 bg-paper/5 p-6 sm:p-8">
            <h3 className="text-xl font-bold">
              Phaway ya llegó a {departments.length} {departments.length === 1 ? 'departamento' : 'departamentos'} del Perú
            </h3>
            <ul className="mt-5 flex flex-wrap gap-2.5">
              {departments.map((d) => (
                <li key={d} className="inline-flex items-center gap-1.5 border border-paper/30 px-3 py-1.5 text-sm font-semibold">
                  <MapPin aria-hidden="true" className="size-4 text-spark-300" />
                  {d}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
