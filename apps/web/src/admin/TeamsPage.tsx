import { PERU_DEPARTMENTS, type TeamDto, type TeamInput } from '@phaway/shared';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '../lib/api-client';
import { imageCompressor } from '../lib/image-compressor';
import { useCoverage, useDeleteTeam, useSaveCoverage, useSaveTeam, useTeams } from '../lib/queries';
import { useConfirm } from './ui/ConfirmDialog';
import { ImageDrop } from './ui/ImageDrop';
import { Modal } from './ui/Modal';

export function TeamsPage() {
  const teams = useTeams();
  const remove = useDeleteTeam();
  const { confirm, confirmDialog } = useConfirm();
  const [editing, setEditing] = useState<TeamDto | 'new' | null>(null);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Equipos</h1>
          <p className="mt-1 text-sm text-graphite">
            Insignias y fotos de la portada. Publica solo equipos que dieron su permiso.
          </p>
        </div>
        <button type="button" onClick={() => setEditing('new')} className="btn btn-solid">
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
              <img src={(t.logoUrl ?? t.photoUrl)!} alt="" className="size-24 object-contain" />
              <span className="text-sm font-semibold">{t.name}</span>
              <span className="text-xs text-graphite">
                {[t.city, t.department].filter(Boolean).join(', ') || 'Sin ubicación'}
                {t.photoUrl ? ' · con foto' : ''}
              </span>
              <div className="flex gap-4 text-sm font-semibold">
                <button type="button" className="inline-flex items-center gap-1 hover:underline" onClick={() => setEditing(t)}>
                  <Pencil className="size-4" />
                  Editar
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-alert hover:underline"
                  onClick={async () => {
                    const ok = await confirm({
                      title: `¿Quitar ${t.name}?`,
                      description: 'Dejará de aparecer en la portada. Puedes volver a agregarlo cuando quieras.',
                    });
                    if (ok) remove.mutate(t.id, { onError: (err) => toast.error(err.message) });
                  }}
                >
                  <Trash2 className="size-4" />
                  Quitar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Coverage />

      {confirmDialog}
      {editing && <TeamModal team={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function Coverage() {
  const coverage = useCoverage();
  const save = useSaveCoverage();
  const [draft, setDraft] = useState<string[] | null>(null);
  const selected = draft ?? coverage.data?.departments ?? [];

  return (
    <section className="rounded-lg border border-line bg-paper p-5">
      <h2 className="text-base font-bold">Departamentos donde llegó Phaway</h2>
      <p className="mt-1 text-sm text-graphite">
        Marca solo los que de verdad atendieron. Los departamentos de los equipos de arriba se suman solos.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {PERU_DEPARTMENTS.map((d) => (
          <label key={d} className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-ink"
              checked={selected.includes(d)}
              onChange={(e) => setDraft(e.target.checked ? [...selected, d] : selected.filter((x) => x !== d))}
            />
            {d}
          </label>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-solid mt-5"
        disabled={!draft || save.isPending || coverage.isPending}
        onClick={() =>
          save.mutate(selected, {
            onSuccess: () => {
              setDraft(null);
              toast.success('Departamentos guardados');
            },
            onError: (err) => toast.error(err.message),
          })
        }
      >
        {save.isPending ? 'Guardando…' : 'Guardar departamentos'}
      </button>
    </section>
  );
}

function TeamModal({ team, onClose }: { team: TeamDto | null; onClose: () => void }) {
  const save = useSaveTeam(team?.id);
  const [form, setForm] = useState<TeamInput>({
    name: team?.name ?? '',
    logoUrl: team?.logoUrl ?? null,
    photoUrl: team?.photoUrl ?? null,
    city: team?.city ?? '',
    department: team?.department ?? null,
  });
  const [uploading, setUploading] = useState<'logoUrl' | 'photoUrl' | null>(null);
  const set = (patch: Partial<TeamInput>) => setForm((f) => ({ ...f, ...patch }));
  const ready = !!form.name.trim() && !!(form.logoUrl || form.photoUrl) && !uploading && !save.isPending;

  const upload = async (field: 'logoUrl' | 'photoUrl', file: File) => {
    setUploading(field);
    try {
      set({ [field]: await api.uploadImage(await imageCompressor.compress(file)) });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo subir la imagen');
    } finally {
      setUploading(null);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    save.mutate(form, {
      onSuccess: () => {
        toast.success('Equipo guardado');
        onClose();
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <Modal open onClose={onClose} size="lg" title={team ? 'Editar equipo' : 'Nuevo equipo'} description="Sube la insignia, la foto del equipo o ambas.">
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Nombre del equipo</span>
          <input className="field" value={form.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Departamento</span>
            <select className="field" value={form.department ?? ''} onChange={(e) => set({ department: e.target.value || null })}>
              <option value="">Elige…</option>
              {PERU_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Ciudad o distrito</span>
            <input className="field" value={form.city ?? ''} maxLength={60} placeholder="Huancapi" onChange={(e) => set({ city: e.target.value })} />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-sm font-semibold">Insignia</p>
            <ImageDrop
              onFile={(f) => upload('logoUrl', f)}
              preview={form.logoUrl}
              busy={uploading === 'logoUrl'}
              onRemove={() => set({ logoUrl: null })}
              removeLabel="Quitar insignia"
            />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Foto del equipo</p>
            <ImageDrop
              onFile={(f) => upload('photoUrl', f)}
              preview={form.photoUrl}
              busy={uploading === 'photoUrl'}
              onRemove={() => set({ photoUrl: null })}
              removeLabel="Quitar foto"
            />
          </div>
        </div>
        {!form.logoUrl && !form.photoUrl && (
          <p className="text-sm text-graphite">El equipo necesita al menos la insignia o la foto para guardarse.</p>
        )}
        <div className="flex justify-end gap-3">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-solid" disabled={!ready}>
            {save.isPending ? 'Guardando…' : 'Guardar equipo'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
