import type { TeamDto } from '@phaway/shared';
import { useTeams } from '../lib/queries';

/** Con pocas insignias una cinta en movimiento se ve vacia: se muestran fijas. */
const MARQUEE_FROM = 6;

export function TeamsStrip() {
  const { data } = useTeams();
  if (!data?.length) return null;
  const moving = data.length >= MARQUEE_FROM;

  return (
    <section className="overflow-hidden border-b border-line bg-paper py-16" aria-labelledby="teams-title">
      <div className="mx-auto max-w-[90rem] px-4 sm:px-8">
        <h2 id="teams-title" className="display text-4xl md:text-5xl">Equipos que visten Phaway</h2>
      </div>
      {moving ? (
        <div className="teams-marquee mt-10">
          <div className="teams-track" style={{ animationDuration: `${data.length * 4}s` }}>
            <Logos teams={data} />
            <Logos teams={data} copy />
          </div>
        </div>
      ) : (
        <div className="mx-auto mt-10 max-w-[90rem] px-4 sm:px-8">
          <Logos teams={data} wrap />
        </div>
      )}
    </section>
  );
}

function Logos({ teams, copy, wrap }: { teams: TeamDto[]; copy?: boolean; wrap?: boolean }) {
  return (
    <ul aria-hidden={copy} className={`flex items-start ${wrap ? 'flex-wrap justify-center gap-y-8' : 'teams-list shrink-0'}`}>
      {teams.map((t) => (
        <li key={t.id} className="flex w-40 shrink-0 flex-col items-center gap-3 px-3 text-center sm:w-52">
          <img src={t.logoUrl} alt="" loading="lazy" className="size-28 object-contain transition-transform duration-300 hover:scale-110 sm:size-36" />
          <span className="text-sm font-semibold text-graphite">{t.name}</span>
        </li>
      ))}
    </ul>
  );
}
