import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../lib/api-client';
import { imageCompressor } from '../lib/image-compressor';
import { useCreateTeam, useDeleteTeam, useTeams } from '../lib/queries';
import { ImageDrop } from './ui/ImageDrop';
import { Modal } from './ui/Modal';

export function TeamsPage() {
  const teams = useTeams();
  const remove = useDeleteTeam();
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Equipos</h1>
          <p className="mt-1 text-sm text-graphite">
            Insignias que aparecen en la portada. Sube solo equipos que autorizaron mostrar su escudo.
          </p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="btn btn-solid">
          <Plus className="size-4" />
          Nuevo equipo
        </button>
      </header>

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
                onClick={() => window.confirm(`¿Quitar ${t.name}?`) && remove.mutate(t.id, { onError: (err) => toast.error(err.message) })}
              >
                <Trash2 className="size-4" />
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && <TeamModal onClose={() => setOpen(false)} />}
    </div>
  );
}

function TeamModal({ onClose }: { onClose: () => void }) {
  const create = useCreateTeam();
  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !file) return;
    setBusy(true);
    try {
      const logoUrl = await api.uploadImage(await imageCompressor.compress(file));
      await create.mutateAsync({ name: name.trim(), logoUrl });
      toast.success('Equipo agregado');
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo agregar el equipo');
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Nuevo equipo" description="Mejor un PNG con fondo transparente.">
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Nombre del equipo</span>
          <input className="field" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        </label>
        <ImageDrop onFile={setFile} preview={preview} busy={busy} />
        <div className="flex justify-end gap-3">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-solid" disabled={busy || !name.trim() || !file}>
            {busy ? 'Subiendo…' : 'Agregar equipo'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
