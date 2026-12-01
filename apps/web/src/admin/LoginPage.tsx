import { zodResolver } from '@hookform/resolvers/zod';
import { buildWhatsAppUrl } from '@phaway/shared';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Phone } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router';
import { z } from 'zod';
import { api } from '../lib/api-client';
import { useSession } from '../lib/queries';

const schema = z.object({
  email: z.email('Escribe un correo válido'),
  password: z.string().min(1, 'Escribe tu contraseña'),
});
type LoginForm = z.infer<typeof schema>;

export function LoginPage() {
  const session = useSession();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(schema) });

  if (session) return <Navigate to="/admin/inicio" replace />;

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError(null);
    try {
      await api.login(email, password);
      navigate('/admin/inicio', { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo iniciar sesión');
    }
  });

  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <div className="flex items-center justify-center px-4 py-16">
        <form onSubmit={onSubmit} noValidate className="w-full max-w-sm">
          <img src="/brand/phaway-negro.png" alt="Phaway" className="mx-auto mb-10 h-16 w-auto md:hidden" />
          <h1 className="text-center text-3xl font-bold">Bienvenido</h1>
          <p className="mt-2 text-center text-graphite">Inicia sesión en tu cuenta</p>

          <label className="mt-8 block">
            <span className="sr-only">Correo</span>
            <span className="relative block">
              <Mail aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-graphite" />
              <input
                type="email"
                autoComplete="username"
                placeholder="tu@correo.com"
                className="field pl-10"
                aria-invalid={!!errors.email}
                {...register('email')}
              />
            </span>
            {errors.email && <span className="mt-1 block text-sm text-alert">{errors.email.message}</span>}
          </label>

          <label className="mt-4 block">
            <span className="sr-only">Contraseña</span>
            <span className="relative block">
              <Lock aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-graphite" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Contraseña"
                className="field pl-10 pr-11"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center text-graphite hover:text-ink"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </span>
            {errors.password && <span className="mt-1 block text-sm text-alert">{errors.password.message}</span>}
          </label>

          <p className="mt-2 text-right text-sm">
            <Link to="/admin/forgot-password" className="font-semibold text-ink underline underline-offset-4 hover:text-spark">
              ¿Olvidaste tu contraseña?
            </Link>
          </p>

          {error && (
            <p role="alert" className="mt-5 border-l-4 border-alert bg-alert/5 px-3 py-2 text-sm text-alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={isSubmitting} className="btn btn-solid mt-6 w-full gap-2">
            {isSubmitting ? 'Entrando…' : 'Iniciar sesión'}
            {!isSubmitting && <ArrowRight aria-hidden="true" className="size-4" />}
          </button>

          <div className="my-6 flex items-center gap-3 text-sm text-graphite">
            <span className="h-px flex-1 bg-line" />
            ¿Necesitas acceso?
            <span className="h-px flex-1 bg-line" />
          </div>

          <a
            href={buildWhatsAppUrl('Hola Phaway, necesito ayuda con el acceso al panel.')}
            target="_blank"
            rel="noopener noreferrer"
            className="btn w-full gap-2 bg-[#25d366] text-ink hover:brightness-95"
          >
            <Phone aria-hidden="true" className="size-4" />
            Contactar por WhatsApp
          </a>
        </form>
      </div>

      <div className="hidden flex-col items-center justify-center bg-ink p-12 text-center text-paper md:flex">
        <img src="/brand/phaway-blanco.png" alt="Phaway" className="h-32 w-auto" />
        <p className="display mt-12 text-4xl">Tu tienda, siempre a la mano</p>
        <p className="mt-4 max-w-sm text-paper/70">
          Gestiona productos, pedidos y clientes de Phaway desde un solo lugar.
        </p>
      </div>
    </div>
  );
}
