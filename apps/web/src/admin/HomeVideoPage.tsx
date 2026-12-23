import { useCallback, useState } from 'react';
import { type FileRejection, useDropzone } from 'react-dropzone';
import { Loader2, RotateCcw, UploadCloud, Video } from 'lucide-react';
import { toast } from 'sonner';
import { FALLBACK_PROCESS_VIDEO } from '../config';
import { api } from '../lib/api-client';
import { useHomeVideo, useUpdateHomeVideo } from '../lib/queries';
import { formatBytes, VideoCompressor, videoCompressor } from '../lib/video-compressor';
import { useConfirm } from './ui/ConfirmDialog';

type Stage =
  | { kind: 'idle' }
  | { kind: 'compressing'; progress: number }
  | { kind: 'uploading' };

function formatUpdatedAt(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleString('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Video del proceso que aparece en el inicio y en Personalizados. El video se comprime
 * en el navegador antes de subirlo (los de celular pesan 40-100 MB; quedan en ~5-8 MB).
 */
export function HomeVideoPage() {
  const video = useHomeVideo();
  const update = useUpdateHomeVideo();
  const [stage, setStage] = useState<Stage>({ kind: 'idle' });
  const { confirm, confirmDialog } = useConfirm();
  const busy = stage.kind !== 'idle';

  const onDrop = useCallback(
    async (files: File[], rejections: FileRejection[]) => {
      if (rejections.length) {
        toast.error('Ese archivo no se puede usar', {
          description: 'Sube un video MP4, MOV o WEBM de hasta 1 GB.',
        });
        return;
      }
      if (!files.length) return;
      setStage({ kind: 'compressing', progress: 0 });
      try {
        const result = await videoCompressor.compress(files[0], (progress) =>
          setStage({ kind: 'compressing', progress }),
        );
        setStage({ kind: 'uploading' });
        const poster = await videoCompressor.poster(result.file).catch(() => null);
        const [url, posterUrl] = await Promise.all([
          api.uploadVideo(result.file),
          poster ? api.uploadImage(poster).catch(() => null) : Promise.resolve(null),
        ]);
        await update.mutateAsync({ url, posterUrl });
        toast.success('Video actualizado', {
          description: result.compressed
            ? `Se redujo de ${formatBytes(result.originalBytes)} a ${formatBytes(result.file.size)}. Ya aparece en el inicio.`
            : `Pesa ${formatBytes(result.file.size)}, no hizo falta reducirlo. Ya aparece en el inicio.`,
        });
      } catch (e) {
        toast.error('No se pudo subir el video', {
          description: e instanceof Error ? e.message : undefined,
        });
      } finally {
        setStage({ kind: 'idle' });
      }
    },
    [update],
  );

  const { getRootProps, getInputProps, isDragActive, open: openPicker } = useDropzone({
    onDrop,
    accept: VideoCompressor.ACCEPT,
    multiple: false,
    maxSize: VideoCompressor.MAX_INPUT_BYTES,
    noClick: true,
    noKeyboard: true,
    disabled: busy,
  });

  const restoreDefault = async () => {
    const ok = await confirm({
      title: '¿Volver al video original?',
      description: 'El inicio mostrará otra vez el video que viene con la página.',
    });
    if (!ok) return;
    try {
      await update.mutateAsync({ url: null, posterUrl: null });
      toast.success('Se restauró el video original');
    } catch (e) {
      toast.error('No se pudo restaurar', {
        description: e instanceof Error ? e.message : undefined,
      });
    }
  };

  const customUrl = video.data?.url ?? null;
  const src = customUrl ?? FALLBACK_PROCESS_VIDEO.url;
  const poster = customUrl ? (video.data?.posterUrl ?? undefined) : FALLBACK_PROCESS_VIDEO.posterUrl;
  const updatedLabel = formatUpdatedAt(video.data?.updatedAt ?? null);

  const statusText =
    stage.kind === 'compressing'
      ? `Reduciendo el peso… ${Math.round(stage.progress * 100)}%`
      : stage.kind === 'uploading'
        ? 'Subiendo video…'
        : isDragActive
          ? 'Suelta el video aquí'
          : 'Arrastra un video o haz clic para elegir';

  return (
    <div className="space-y-6">
      {confirmDialog}
      <header>
        <p className="inline-flex items-center gap-2 text-sm text-graphite">
          <Video className="size-4" />
          Catálogo
        </p>
        <h1 className="mt-1 text-2xl font-bold">Video del inicio</h1>
        <p className="mt-1 text-sm text-graphite">
          El video del proceso que se muestra en el inicio y en Personalizados. Subir uno nuevo
          reemplaza al actual.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-2">
        <div
          {...getRootProps()}
          onClick={busy ? undefined : openPicker}
          role="button"
          tabIndex={0}
          aria-disabled={busy}
          onKeyDown={(e) => {
            if (!busy && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              openPicker();
            }
          }}
          className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition-all ${
            busy
              ? 'cursor-wait border-spark bg-spark-100/40'
              : isDragActive
                ? 'cursor-pointer border-spark bg-spark-100/50'
                : 'cursor-pointer border-line bg-cloud/40 hover:border-graphite hover:bg-cloud'
          }`}
        >
          <input {...getInputProps()} />
          <div
            className={`mb-3 grid size-14 place-items-center rounded-full ${isDragActive || busy ? 'bg-spark text-paper' : 'bg-paper text-spark shadow-sm ring-1 ring-line'}`}
          >
            {busy ? <Loader2 className="size-7 animate-spin" /> : <UploadCloud className="size-7" />}
          </div>
          <p className="text-sm font-semibold" aria-live="polite">
            {statusText}
          </p>
          {stage.kind === 'compressing' && (
            <div className="mt-3 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-line">
              <div
                className="h-full bg-spark transition-[width]"
                style={{ width: `${Math.round(stage.progress * 100)}%` }}
              />
            </div>
          )}
          <p className="mt-2 text-xs text-graphite">
            MP4, MOV o WEBM, hasta 1 GB. Si pesa mucho, se reduce solo a 1080p antes de subir.
          </p>
          {busy && (
            <p className="mt-1 text-xs text-graphite">No cierres esta pestaña hasta que termine.</p>
          )}
        </div>

        <aside className="rounded-lg border border-line bg-paper p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-graphite">
            Video actual
          </h2>
          {video.isPending ? (
            <p className="mt-6 text-sm text-graphite">Cargando…</p>
          ) : (
            <>
              <video
                key={src}
                src={src}
                poster={poster}
                controls
                playsInline
                preload="metadata"
                className="mt-4 max-h-96 w-auto max-w-full rounded-md border border-line bg-ink"
              />
              <p className="mt-3 text-xs text-graphite">
                {customUrl
                  ? updatedLabel && `Subido el ${updatedLabel}`
                  : 'Se está mostrando el video que viene con la página.'}
              </p>
              {customUrl && (
                <button
                  type="button"
                  onClick={restoreDefault}
                  disabled={update.isPending || busy}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-line bg-paper px-3 py-1.5 text-sm font-semibold text-ink hover:border-spark hover:text-spark disabled:opacity-50"
                >
                  <RotateCcw className="size-4" />
                  Volver al video original
                </button>
              )}
            </>
          )}
        </aside>
      </section>

      <section className="rounded-lg border border-dashed border-line bg-paper p-5 text-sm text-graphite">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">Consejos</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>Duración ideal: 30 a 60 segundos. Más largo, la gente no lo termina de ver.</li>
          <li>Vertical (como TikTok o Reels) u horizontal: los dos se ven bien.</li>
          <li>Usa Chrome o Edge en computadora: reducen el video mucho más rápido.</li>
          <li>La portada se saca sola del segundo 1 del video.</li>
        </ul>
      </section>
    </div>
  );
}
