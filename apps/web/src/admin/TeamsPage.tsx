import { Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../lib/api-client';
import { imageCompressor } from '../lib/image-compressor';
import { useCreateTeam, useDeleteTeam, useTeams } from '../lib/queries';

export function TeamsPage() {
  const teams = useTeams();
  const create = useCreateTeam();
  const remove = useDeleteTeam();
  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !file) return;
    setBusy(true);
    try {
      const logoUrl = await api.uploadImage(await imageCompressor.compress(file));
      await create.mutateAsync({ name: name.trim(), logoUrl });
      setName('');
      setFile(null);
      if (input.current) input.current.value = '';
      toast.success('Equipo agregado');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo agregar el equipo');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Equipos</h1>
        <p className="mt-1 text-sm text-graphite">
          Insignias que aparecen en la portada. Sube solo equipos que autorizaron mostrar su escudo. Mejor en PNG con fondo transparente.
        </p>
      </header>

      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-4 rounded-lg border border-line bg-paper p-4">
        <label className="grow">
          <span className="mb-1.5 block text-sm font-semibold">Nombre del equipo</span>
          <input className="field" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Insignia</span>
          <input ref={input} type="file" accept="image/png,image/webp,image/jpeg" className="text-sm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <button type="submit" className="btn btn-solid" disabled={busy || !name.trim() || !file}>
          <Upload className="size-4" />
          {busy ? 'Subiendo…' : 'Agregar'}
        </button>
      </form>

      {teams.isPending ? (
        <p className="text-sm text-graphite">Cargando…</p>
      ) : teams.isError ? (
        <p className="text-sm text-alert">No se pudieron cargar los equipos.</p>
      ) : teams.data.length === 0 ? (
        <p className="rounded-lg border border-line p-10 text-center text-sm text-graphite">Aún no hay equipos.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {teams.data.map((t) => (
            <li key={t.id} className="flex flex-col items-center gap-2 rounded-lg border border-line bg-paper p-4 text-center">
              <img src={t.logoUrl} alt="" className="size-24 object-contain" />
              <span className="text-sm font-semibold">{t.name}</span>
              <button
                type="button"
                className="inline-flex items-center gap-1 text-sm font-semibold text-alert hover:underline"
                onClick={() => window.confirm(`Quitar ${t.name}?`) && remove.mutate(t.id, { onError: (err) => toast.error(err.message) })}
              >
                <Trash2 className="size-4" />
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
