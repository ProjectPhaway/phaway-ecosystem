import { buildWhatsAppUrl } from '@phaway/shared';
import { CONTACT, STORE } from '../config';

export function ComplaintsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-8 md:py-20">
      <img src="/brand/libro-reclamaciones.svg" alt="Libro de Reclamaciones" className="w-64 max-w-full" />
      <h1 className="mt-8 text-3xl font-bold">Libro de Reclamaciones</h1>
      <p className="mt-4 leading-relaxed text-graphite">
        Conforme al Código de Protección y Defensa del Consumidor, puedes registrar tu reclamo o
        queja. El formulario virtual estará disponible pronto; mientras tanto, solicita el libro en
        nuestra tienda o escríbenos.
      </p>
      <dl className="mt-8 space-y-4">
        <div>
          <dt className="font-semibold">Tienda</dt>
          <dd className="text-graphite">{STORE.address}</dd>
        </div>
        <div>
          <dt className="font-semibold">Horario</dt>
          <dd className="text-graphite">{CONTACT.hours}</dd>
        </div>
      </dl>
      <a
        href={buildWhatsAppUrl('Hola Phaway, quiero registrar un reclamo o queja.')}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-solid mt-8"
      >
        Escribir por WhatsApp
      </a>
    </div>
  );
}
