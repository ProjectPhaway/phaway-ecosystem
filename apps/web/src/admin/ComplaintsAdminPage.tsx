import type { ComplaintDto } from '@phaway/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAnswerComplaint, useComplaints } from '../lib/queries';

const date = (iso: string) => new Date(iso).toLocaleDateString('es-PE', { timeZone: 'America/Lima' });

export function ComplaintsAdminPage() {
  const complaints = useComplaints();
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Libro de Reclamaciones</h1>
        <p className="mt-1 text-sm text-graphite">
          Reclamos y quejas recibidos. Registrar la respuesta aquí no la envía al cliente: envíala por el medio que eligió.
        </p>
      </header>
      {complaints.isPending ? (
        <p className="text-sm text-graphite">Cargando…</p>
      ) : complaints.isError ? (
        <p className="text-sm text-alert">No se pudieron cargar los reclamos.</p>
      ) : complaints.data.length === 0 ? (
        <p className="rounded-lg border border-line p-10 text-center text-sm text-graphite">Aún no hay reclamos.</p>
      ) : (
        <ul className="space-y-3">
          {complaints.data.map((c) => (
            <Item key={c.id} complaint={c} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Item({ complaint: c }: { complaint: ComplaintDto }) {
  const answer = useAnswerComplaint();
  const [text, setText] = useState('');
  const overdue = !c.answeredAt && new Date(c.dueAt) < new Date();
  const rows: [string, string | null | undefined][] = [
    ['Documento', `${c.documentType} ${c.documentNumber}`],
    ['Contacto', `${c.phone} · ${c.email}`],
    ['Dirección', [c.address, c.district, c.province, c.department, c.addressReference].filter(Boolean).join(', ')],
    ['Respuesta por', c.responseChannel === 'correo' ? 'Correo' : `WhatsApp al ${c.phone}`],
    ['Apoderado', c.guardianName],
    ['Compra', [c.purchaseChannel, c.orderNumber, `S/ ${Number(c.claimedAmount).toFixed(2)}`].filter(Boolean).join(' · ')],
    ['Producto', c.productDetail],
    ['Motivo', `${c.reason} / ${c.subReason}`],
    ['Detalle', c.detail],
    ['Solicita', c.consumerRequest],
  ];
  return (
    <li className="rounded-lg border border-line bg-paper">
      <details>
        <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 p-4">
          <span>
            <strong>{c.code}</strong> · {c.type} · {c.firstName} {c.lastName}
          </span>
          <span className={`text-sm font-semibold ${overdue ? 'text-alert' : 'text-graphite'}`}>
            {c.answeredAt ? `Respondido ${date(c.answeredAt)}` : `${overdue ? 'Vencido' : 'Responder hasta'} ${date(c.dueAt)}`}
          </span>
        </summary>
        <div className="space-y-4 border-t border-line p-4 text-sm">
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[9rem_1fr]">
            {rows.filter(([, v]) => v).map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="font-semibold">{label}</dt>
                <dd className="whitespace-pre-line text-graphite">{value}</dd>
              </div>
            ))}
          </dl>
          {c.answeredAt ? (
            <p className="whitespace-pre-line border-l-4 border-ink pl-3">{c.response}</p>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                answer.mutate(
                  { id: c.id, response: text.trim() },
                  { onSuccess: () => toast.success('Respuesta registrada'), onError: (err) => toast.error(err.message) },
                );
              }}
            >
              <textarea className="field min-h-24" aria-label="Respuesta" value={text} onChange={(e) => setText(e.target.value)} placeholder="Respuesta enviada al cliente" />
              <button type="submit" className="btn btn-solid" disabled={!text.trim() || answer.isPending}>
                Registrar respuesta
              </button>
            </form>
          )}
        </div>
      </details>
    </li>
  );
}
