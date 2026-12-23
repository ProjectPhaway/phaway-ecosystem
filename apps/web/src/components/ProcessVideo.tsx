import { FALLBACK_PROCESS_VIDEO } from '../config';
import { useHomeVideo } from '../lib/queries';

/**
 * Video del proceso (con voz). Lo edita el panel en "Video del inicio".
 * `preload="none"`: no descarga nada hasta que la persona le da play.
 */
export function ProcessVideo({ className = '' }: { className?: string }) {
  const { data } = useHomeVideo();
  const custom = data?.url ?? null;
  const src = custom ?? FALLBACK_PROCESS_VIDEO.url;
  const poster = custom ? (data?.posterUrl ?? undefined) : FALLBACK_PROCESS_VIDEO.posterUrl;

  return (
    <video
      key={src}
      className={`mx-auto max-h-[80vh] w-auto max-w-full bg-paper/10 ${className}`}
      src={src}
      poster={poster}
      controls
      playsInline
      preload="none"
    >
      Tu navegador no puede reproducir este video.
    </video>
  );
}
