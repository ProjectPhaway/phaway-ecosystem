import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  CanvasSink,
  Conversion,
  Input,
  Mp4OutputFormat,
  Output,
  Quality,
  canEncodeAudio,
  canEncodeVideo,
} from 'mediabunny';

export interface CompressedVideo {
  file: File;
  /** false si el video ya era liviano y se sube tal cual. */
  compressed: boolean;
  originalBytes: number;
}

/**
 * Reduce videos en el navegador antes de subirlos (WebCodecs, aceleracion por hardware):
 * un video de celular de 30-40 s y 40-100 MB queda en ~5-8 MB a 1080p, que carga rapido
 * en datos moviles. Asi el API mantiene un limite de proteccion bajo.
 */
export class VideoCompressor {
  /** Lado corto maximo: 1080 px (1080x1920 vertical o 1920x1080 horizontal). */
  static readonly MAX_SHORT_SIDE = 1080;
  static readonly VIDEO_BITRATE = 1_500_000;
  static readonly AUDIO_BITRATE = 128_000;
  /** Por debajo de esto (y ya en MP4/WEBM) no vale la pena recomprimir. */
  static readonly SKIP_BELOW_BYTES = 8 * 1024 * 1024;
  /** Lo que acepta el API sin comprimir (si el navegador no puede comprimir). */
  static readonly MAX_UPLOAD_BYTES = 40 * 1024 * 1024;
  static readonly MAX_INPUT_BYTES = 1024 * 1024 * 1024;
  static readonly ACCEPT = {
    'video/mp4': ['.mp4', '.m4v'],
    'video/quicktime': ['.mov'],
    'video/webm': ['.webm'],
  };

  private static isWebReady(file: File) {
    return file.type === 'video/mp4' || file.type === 'video/webm';
  }

  async compress(file: File, onProgress?: (fraction: number) => void): Promise<CompressedVideo> {
    const originalBytes = file.size;
    if (VideoCompressor.isWebReady(file) && file.size <= VideoCompressor.SKIP_BELOW_BYTES) {
      return { file, compressed: false, originalBytes };
    }

    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    try {
      const track = await input.getPrimaryVideoTrack();
      if (!track) throw new Error('el archivo no tiene imagen de video');

      const w = track.displayWidth;
      const h = track.displayHeight;
      const scale = Math.min(1, VideoCompressor.MAX_SHORT_SIDE / Math.min(w, h));
      // H.264 exige dimensiones pares.
      const width = Math.round((w * scale) / 2) * 2;
      const height = Math.round((h * scale) / 2) * 2;

      const videoQuality = new Quality({ bitrate: VideoCompressor.VIDEO_BITRATE });
      const audioQuality = new Quality({ bitrate: VideoCompressor.AUDIO_BITRATE });
      const [videoOk, audioOk] = await Promise.all([
        canEncodeVideo('avc', { width, height, quality: videoQuality }),
        canEncodeAudio('aac', { quality: audioQuality }),
      ]);
      if (!videoOk) return this.uncompressed(file);

      const target = new BufferTarget();
      const output = new Output({
        // Indice al inicio: el video empieza a reproducirse antes de terminar de descargar.
        format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
        target,
      });
      const conversion = await Conversion.init({
        input,
        output,
        tracks: 'primary',
        video: { width, height, fit: 'contain', codec: 'avc', quality: videoQuality, forceTranscode: true },
        // Sin encoder AAC (Firefox) se descarta el audio antes que fallar.
        audio: audioOk ? { codec: 'aac', quality: audioQuality } : { discard: true },
        showWarnings: false,
      });
      if (!conversion.isValid) return this.uncompressed(file);
      if (onProgress) conversion.onProgress = (p) => onProgress(Math.min(1, p));
      await conversion.execute();

      if (!target.buffer) throw new Error('no se pudo generar el video comprimido');
      const out = new File([target.buffer], file.name.replace(/\.[^.]+$/, '') + '.mp4', {
        type: 'video/mp4',
      });
      // Si comprimido pesa mas (video ya optimizado), se sube el original.
      if (VideoCompressor.isWebReady(file) && out.size >= file.size) {
        return { file, compressed: false, originalBytes };
      }
      return { file: out, compressed: true, originalBytes };
    } finally {
      input.dispose();
    }
  }

  /** Navegador sin WebCodecs: sube el original solo si el API lo acepta. */
  private uncompressed(file: File): CompressedVideo {
    if (VideoCompressor.isWebReady(file) && file.size <= VideoCompressor.MAX_UPLOAD_BYTES) {
      return { file, compressed: false, originalBytes: file.size };
    }
    throw new Error(
      'este navegador no puede comprimir el video. Ábrelo en Chrome o Edge actualizado.',
    );
  }

  /** Captura un cuadro del video (al segundo 1) como imagen de portada WEBP/PNG. */
  async poster(file: File, atSeconds = 1): Promise<File> {
    // Se decodifica el cuadro directo del archivo: con <video> + seek el cuadro a veces
    // todavia no esta pintado y la portada sale negra.
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    try {
      const track = await input.getPrimaryVideoTrack();
      if (!track) throw new Error('el archivo no tiene imagen de video');
      const duration = await track.computeDuration();
      const sink = new CanvasSink(track, { poolSize: 1 });
      const frame = await sink.getCanvas(Math.min(atSeconds, Math.max(0, duration - 0.1)));
      if (!frame) throw new Error('no se pudo leer el cuadro de portada');

      const { canvas } = frame;
      const blob =
        canvas instanceof HTMLCanvasElement
          ? await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8))
          : await canvas.convertToBlob({ type: 'image/webp', quality: 0.8 });
      if (!blob) throw new Error('no se pudo crear la portada');
      const ext = blob.type === 'image/webp' ? 'webp' : 'png';
      return new File([blob], `portada.${ext}`, { type: blob.type });
    } finally {
      input.dispose();
    }
  }
}

export const videoCompressor = new VideoCompressor();

export function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.round(bytes / 1024)} KB`;
}
