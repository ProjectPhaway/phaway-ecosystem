import { buildWhatsAppUrl } from '@phaway/shared';
import { ProductGrid } from '../components/ProductGrid';
import { FABRICS } from '../config';
import { formatPrice } from '../lib/product-view';
import { useProducts } from '../lib/queries';

const QUOTE_MESSAGE = 'Hola Phaway, quiero cotizar uniformes personalizados para mi equipo.';

const WORKS = [
  { src: '/personalizados/koala.jpg', alt: 'Camiseta verde y blanca con mascota de koala, para Koala Corporativo' },
  { src: '/personalizados/fuego.jpg', alt: 'Camiseta roja con llamas blancas y número 10' },
  { src: '/personalizados/morado.jpg', alt: 'Camiseta negra y morada con escudo de colegio y auspiciador' },
];

const STEPS = [
  ['Cuéntanos tu idea', 'Envíanos por WhatsApp tu escudo, colores, auspiciadores y cuántas prendas necesitas por talla, para dama y varón.'],
  ['Diseñamos tu propuesta', 'Nuestro equipo de diseño arma el uniforme y te lo enviamos para que lo apruebes o pidas cambios.'],
  ['Separas con el 50%', 'Con el diseño aprobado y el adelanto, pasamos a producción.'],
  ['Producimos', 'Cortamos, sublimamos, cosemos y revisamos cada prenda: talla, nombre y número.'],
  ['Pagas el 50% y lo recibes', 'Enviamos por agencia a cualquier ciudad del Perú.'],
];

/** Modelos publicados como "a pedido"; la seccion se oculta si aun no hay. */
function CustomModels() {
  const { data } = useProducts({ saleMode: 'custom' });
  if (!data?.length) return null;
  return (
    <section className="mx-auto max-w-[90rem] px-4 pb-16 pt-4 sm:px-8" aria-labelledby="models-title">
      <h2 id="models-title" className="display text-4xl md:text-5xl">Modelos para personalizar</h2>
      <p className="mt-3 text-graphite">Pedido mínimo: 12 unidades.</p>
      <div className="mt-8">
        <ProductGrid products={data} />
      </div>
    </section>
  );
}

function Fabrics() {
  return (
    <section className="border-y border-line bg-cloud" aria-labelledby="fabrics-title">
      <div className="mx-auto max-w-[90rem] px-4 py-16 sm:px-8">
        <h2 id="fabrics-title" className="display text-4xl md:text-5xl">Elige tu tela</h2>
        <p className="mt-3 max-w-xl text-graphite">
          Tres telas, tres precios. Elige con cuál quieres tu uniforme y te enviamos la cotización.
          Pedido mínimo: 12 unidades.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {FABRICS.map((f, i) => (
            <li key={f.name} className={`flex flex-col border bg-paper p-6 ${i === FABRICS.length - 1 ? 'border-ink' : 'border-line'}`}>
              <h3 className="text-2xl font-bold">Tela {f.name}</h3>
              <p className="mt-2 text-lg tabular-nums">
                {f.price ? (
                  <>
                    <span className="text-sm text-graphite">Desde </span>
                    <strong>{formatPrice(f.price)}</strong>
                    <span className="text-sm text-graphite"> por prenda</span>
                  </>
                ) : (
                  <span className="text-graphite">Precio a cotizar</span>
                )}
              </p>
              <a
                href={buildWhatsAppUrl(`Hola Phaway, quiero cotizar uniformes personalizados en Tela ${f.name} para mi equipo.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp mt-6"
              >
                Cotizar con Tela {f.name}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-graphite">¿Quieres tocarlas antes de elegir? Visítanos en tienda.</p>
      </div>
    </section>
  );
}

export function CustomPage() {
  return (
    <>
      <section className="water relative overflow-hidden border-b border-line">
        <div aria-hidden="true" className="drift pointer-events-none absolute -right-10 top-0 size-96 rounded-full bg-spark-300/60 blur-3xl" />
        <div className="relative mx-auto grid max-w-[90rem] gap-10 px-4 pb-14 pt-14 sm:px-8 md:pt-20 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <h1 className="display text-[clamp(2.1rem,7.4vw,7rem)]">
            Uniformes
            <br />personalizados.
          </h1>
          <div>
            <p className="max-w-md text-lg leading-relaxed text-graphite">
              Camisetas, shorts y chalecos sublimados con tu escudo, tus colores y el nombre y
              número de cada jugador. Para clubes, colegios, empresas y campeonatos.
            </p>
            <p className="mt-3 font-semibold">Pedido mínimo: 12 unidades.</p>
            <a href={buildWhatsAppUrl(QUOTE_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp mt-6">
              Cotizar por WhatsApp
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[90rem] px-4 py-16 sm:px-8" aria-labelledby="works-title">
        <h2 id="works-title" className="display text-4xl md:text-5xl">Trabajos recientes</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORKS.map((w) => (
            <li key={w.src} className="bg-concrete">
              <img src={w.src} alt={w.alt} loading="lazy" className="w-full" />
            </li>
          ))}
        </ul>
      </section>

      <Fabrics />

      <CustomModels />

      <section className="water-dark relative overflow-hidden" aria-labelledby="process-title">
        <div aria-hidden="true" className="drift pointer-events-none absolute left-0 top-10 size-96 rounded-full bg-spark/40 blur-3xl" />
        <div className="relative mx-auto grid max-w-[90rem] gap-12 px-4 py-20 sm:px-8 lg:grid-cols-2">
          <div>
            <h2 id="process-title" className="display text-5xl md:text-6xl">Así trabajamos</h2>
            <ol className="mt-10 divide-y divide-paper/25 border-y border-paper/25">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="flex gap-6 py-5">
                  <span className="display w-8 shrink-0 text-3xl tabular-nums">{i + 1}</span>
                  <div>
                    <p className="font-bold">{title}</p>
                    <p className="mt-1 text-sm text-paper/70">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <figure className="self-center">
            <video
              className="mx-auto max-h-[80vh] w-auto max-w-full bg-paper/10"
              src="/media/paris-clip-voz1.mp4"
              poster="/media/paris-clip-voz1-poster.jpg"
              controls
              playsInline
              preload="none"
            >
              Tu navegador no puede reproducir este video.
            </video>
            <figcaption className="mt-3 text-sm text-paper/60">Del diseño a la prenda terminada.</figcaption>
          </figure>
        </div>
      </section>
    </>
  );
}
