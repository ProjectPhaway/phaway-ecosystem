import { zodResolver } from '@hookform/resolvers/zod';
import type { ComplaintReceiptDto } from '@phaway/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { CONTACT, LEGAL, STORE } from '../config';
import { api } from '../lib/api-client';

const req = (max: number) => z.string().trim().min(1, 'Campo obligatorio').max(max, `Máximo ${max} caracteres`);
const opt = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);

const schema = z
  .object({
    firstName: req(80),
    lastName: req(80),
    secondLastName: opt(80),
    documentType: z.enum(['DNI', 'CE', 'Pasaporte', 'Otros']),
    documentNumber: z.string().trim().regex(/^[A-Za-z0-9-]{6,20}$/, 'Revisa el número'),
    phone: z.string().trim().regex(/^\+?[\d\s-]{6,20}$/, 'Revisa el celular'),
    email: z.email('Escribe un correo válido'),
    department: req(60),
    province: req(60),
    district: req(60),
    address: req(200),
    addressReference: opt(200),
    responseChannel: z.enum(['correo', 'whatsapp']),
    isMinor: z.enum(['no', 'si']),
    guardianName: opt(160).optional(),
    purchaseChannel: req(80),
    orderNumber: opt(40),
    claimedAmount: z.string().trim().regex(/^\d{1,8}(\.\d{1,2})?$/, 'Escribe un monto como 35.00'),
    productDetail: req(500),
    type: z.enum(['reclamo', 'queja']),
    reason: req(120),
    subReason: req(120),
    detail: req(2000),
    consumerRequest: req(1000),
    acceptsPrivacy: z.boolean().refine((v) => v, 'Debes aceptar para enviar'),
  })
  .refine((v) => v.isMinor === 'no' || !!v.guardianName, {
    path: ['guardianName'],
    message: 'Escribe el nombre del padre, madre o apoderado',
  });
type FormValues = z.infer<typeof schema>;

export function ComplaintsPage() {
  const [receipt, setReceipt] = useState<ComplaintReceiptDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    shouldUnregister: true,
    defaultValues: { documentType: 'DNI', responseChannel: 'correo', isMinor: 'no', type: 'reclamo', acceptsPrivacy: false },
  });

  const onSubmit = handleSubmit(async ({ isMinor, guardianName, ...values }) => {
    setError(null);
    try {
      setReceipt(
        await api.createComplaint({
          ...values,
          isMinor: isMinor === 'si',
          ...(isMinor === 'si' && { guardianName }),
        }),
      );
      window.scrollTo(0, 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar el reclamo');
    }
  });

  const input = (name: keyof FormValues, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={label} error={errors[name]?.message}>
      <input className="field" aria-invalid={!!errors[name]} {...props} {...register(name)} />
    </Field>
  );
  const area = (name: keyof FormValues, label: string) => (
    <Field label={label} error={errors[name]?.message} wide>
      <textarea className="field min-h-28" aria-invalid={!!errors[name]} {...register(name)} />
    </Field>
  );
  const select = (name: keyof FormValues, label: string, options: [string, string][]) => (
    <Field label={label} error={errors[name]?.message}>
      <select className="field" aria-invalid={!!errors[name]} {...register(name)}>
        {options.map(([value, text]) => (
          <option key={value} value={value}>{text}</option>
        ))}
      </select>
    </Field>
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-8">
      <img src="/brand/libro-reclamaciones.svg" alt="" className="w-56 max-w-full" />
      <h1 className="mt-6 text-3xl font-bold">Libro de Reclamaciones</h1>
      <p className="mt-3 text-sm text-graphite">
        {LEGAL.businessName}
        {LEGAL.ruc && ` · RUC ${LEGAL.ruc}`} · {LEGAL.address || STORE.address}
      </p>

      {receipt ? (
        <div role="status" className="mt-8 border border-ink p-6">
          <h2 className="text-xl font-bold">Registrado con el número {receipt.code}</h2>
          <p className="mt-3 text-graphite">
            Anota este número. Responderemos a más tardar el{' '}
            {new Date(receipt.dueAt).toLocaleDateString('es-PE', { timeZone: 'America/Lima' })}.
          </p>
          <button type="button" className="btn btn-outline mt-5" onClick={() => window.print()}>
            Imprimir constancia
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="mt-8 space-y-10">
          <Section title="Tus datos">
            {input('firstName', 'Nombre *', { autoComplete: 'given-name' })}
            {input('lastName', 'Primer apellido *', { autoComplete: 'family-name' })}
            {input('secondLastName', 'Segundo apellido')}
            {select('documentType', 'Tipo de documento *', [['DNI', 'DNI'], ['CE', 'CE'], ['Pasaporte', 'Pasaporte'], ['Otros', 'Otros']])}
            {input('documentNumber', 'Número de documento *')}
            {input('phone', 'Celular *', { type: 'tel', autoComplete: 'tel' })}
            {input('email', 'Correo electrónico *', { type: 'email', autoComplete: 'email' })}
            {select('responseChannel', '¿Cómo quieres la respuesta? *', [['correo', 'Correo electrónico'], ['whatsapp', 'WhatsApp']])}
            {input('department', 'Departamento *')}
            {input('province', 'Provincia *')}
            {input('district', 'Distrito *')}
            {input('address', 'Dirección *', { autoComplete: 'street-address' })}
            {input('addressReference', 'Referencia')}
            {select('isMinor', '¿Eres menor de edad? *', [['no', 'No'], ['si', 'Sí']])}
            {watch('isMinor') === 'si' && input('guardianName', 'Padre, madre o apoderado *')}
          </Section>

          <Section title="Tu compra">
            {select('purchaseChannel', 'Dónde compraste *', [['', 'Elige…'], ['Tienda física', `Tienda física (${STORE.address})`], ['WhatsApp', `WhatsApp ${CONTACT.whatsappDisplay}`], ['Página web', 'Página web']])}
            {input('orderNumber', 'Número de pedido', { placeholder: 'PH-261202-AB12' })}
            {input('claimedAmount', 'Monto reclamado (S/) *', { inputMode: 'decimal', placeholder: '35.00' })}
            {area('productDetail', 'Producto o servicio *')}
          </Section>

          <Section title="Detalle">
            {select('type', 'Tipo *', [['reclamo', 'Reclamo'], ['queja', 'Queja']])}
            <p className="self-end text-sm text-graphite">
              Reclamo: disconformidad con el producto o servicio. Queja: disconformidad con la atención.
            </p>
            {input('reason', 'Motivo *')}
            {input('subReason', 'Submotivo *')}
            {area('detail', 'Cuéntanos qué pasó *')}
            {area('consumerRequest', '¿Qué solicitas? *')}
          </Section>

          <div className="space-y-3 text-sm text-graphite">
            <label className="flex cursor-pointer gap-3">
              <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-ink" {...register('acceptsPrivacy')} />
              <span>
                Autorizo a {LEGAL.businessName} a usar mis datos personales únicamente para atender y
                registrar este reclamo o queja.
              </span>
            </label>
            {errors.acceptsPrivacy && <p className="text-alert">{errors.acceptsPrivacy.message}</p>}
            <p>
              Presentar un reclamo no impide acudir a otras vías de solución de controversias ni es
              requisito previo para denunciar ante INDECOPI. El proveedor responde en un plazo máximo
              de quince (15) días hábiles.
            </p>
          </div>

          {error && <p role="alert" className="border-l-4 border-alert bg-alert/5 px-3 py-2 text-sm text-alert">{error}</p>}
          <button type="submit" className="btn btn-solid w-full sm:w-auto" disabled={isSubmitting}>
            {isSubmitting ? 'Enviando…' : 'Enviar'}
          </button>
        </form>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-ink pt-5">
      <legend className="pr-3 text-lg font-bold">{title}</legend>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Field({ label, error, wide, children }: { label: string; error?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="text-sm font-semibold">{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {error && <span className="mt-1 block text-sm text-alert">{error}</span>}
    </label>
  );
}
