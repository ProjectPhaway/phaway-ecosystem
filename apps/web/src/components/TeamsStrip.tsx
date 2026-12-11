import type { TeamDto } from '@phaway/shared';
import { MapPin } from 'lucide-react';
import type { ReactNode } from 'react';
import { useCoverage, useTeams } from '../lib/queries';

/** Desde cuantos elementos una cinta se mueve sola; con menos se muestran fijos. */
const MARQUEE_FROM = 4;

interface MarqueeProps {
  teams: TeamDto[];
  /** Elementos minimos por vuelta para cubrir pantallas anchas sin huecos (depende del ancho de cada uno). */
  minPerLoop: number;
  /** Segundos que tarda cada elemento en pasar: a mas ancho, mas segundos, para una velocidad pareja. */
  secondsPerItem: number;
  listClassName?: string;
  renderItem: (team: TeamDto) => ReactNode;
}

/**
 * Cinta que se desplaza sola y se pausa al pasar el mouse.
 * Con pocos elementos los repite hasta llenar el ancho; las repeticiones
 * se ocultan a lectores de pantalla. La animacion (-50%) esta en index.css.
 */
function Marquee({ teams, minPerLoop, secondsPerItem, listClassName = '', renderItem }: MarqueeProps) {
  const loop = Array.from({ length: Math.ceil(minPerLoop / teams.length) }, () => teams).flat();
  const list = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className={`flex shrink-0 items-start ${listClassName}`}>
      {loop.map((t, i) => (
        <li key={`${t.id}-${i}`} aria-hidden={i >= teams.length || undefined} className="shrink-0">
          {renderItem(t)}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="teams-marquee">
      <div className="teams-track" style={{ animationDuration: `${loop.length * secondsPerItem}s` }}>
        {list(false)}
        {list(true)}
      </div>
    </div>
  );
}

export function TeamsStrip() {
  const { data } = useTeams();
  const teams = data?.filter((t) => t.logoUrl);
  if (!teams?.length) return null;

  return (
    <section className="overflow-hidden border-b border-line bg-paper py-16" aria-labelledby="teams-title">
      <div className="mx-auto max-w-[90rem] px-4 sm:px-8">
        <h2 id="teams-title" className="display text-4xl md:text-5xl">Equipos y academias que visten Phaway</h2>
      </div>
      <div className="mt-10">
        {teams.length >= MARQUEE_FROM ? (
          <Marquee teams={teams} minPerLoop={10} secondsPerItem={4} renderItem={(t) => <Logo team={t} />} />
        ) : (
          <ul className="mx-auto flex max-w-[90rem] flex-wrap items-start justify-center gap-y-8 px-4 sm:px-8">
            {teams.map((t) => (
              <li key={t.id}>
                <Logo team={t} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Logo({ team }: { team: TeamDto }) {
  return (
    <div className="flex w-40 flex-col items-center gap-3 px-3 text-center sm:w-52">
      <img src={team.logoUrl!} alt="" loading="lazy" className="size-28 object-contain transition-transform duration-300 hover:scale-110 sm:size-36" />
      <span className="text-sm font-semibold text-graphite">{team.name}</span>
    </div>
  );
}

function TeamPhoto({ team, className = '' }: { team: TeamDto; className?: string }) {
  return (
    <figure className={className}>
      <img src={team.photoUrl!} alt={`Equipo ${team.name} con uniforme Phaway`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
      <figcaption className="mt-3">
        <span className="block text-lg font-bold">{team.name}</span>
        {(team.city || team.department) && (
          <span className="flex items-center gap-1.5 text-sm text-paper/70">
            <MapPin aria-hidden="true" className="size-4" />
            {[...new Set([team.city, team.department].filter(Boolean))].join(', ')}
          </span>
        )}
      </figcaption>
    </figure>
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

        {photos.length > 0 && photos.length < MARQUEE_FROM && (
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((t) => (
              <li key={t.id}>
                <TeamPhoto team={t} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {photos.length >= MARQUEE_FROM && (
        <div className="relative mt-10">
          <Marquee
            teams={photos}
            minPerLoop={7}
            secondsPerItem={8}
            renderItem={(t) => <TeamPhoto team={t} className="w-72 pr-5 sm:w-[26rem]" />}
          />
        </div>
      )}

      <div className="relative mx-auto max-w-[90rem] px-4 sm:px-8">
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
