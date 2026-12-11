import { Loader2, Trash2, UploadCloud } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { ImageCompressor } from '../../lib/image-compressor';

interface Props {
  /** Se llama con la imagen elegida o soltada (sin comprimir). */
  onFile: (file: File) => void;
  preview?: string | null;
  busy?: boolean;
  /** Si se pasa y hay imagen, muestra el boton para quitarla. */
  onRemove?: () => void;
  /** Texto del boton de quitar. Default: "Quitar imagen". */
  removeLabel?: string;
}

/** Zona de arrastrar y soltar para UNA imagen, con el mismo estilo que las fotos de producto. */
export function ImageDrop({ onFile, preview, busy, onRemove, removeLabel = 'Quitar imagen' }: Props) {
  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop: (files) => files[0] && onFile(files[0]),
    accept: { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'] },
    maxSize: ImageCompressor.MAX_INPUT_BYTES,
    multiple: false,
    disabled: busy,
  });

  return (
    <div>
      <div
        {...getRootProps()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition-all ${
          isDragActive ? 'border-spark bg-spark-100/50' : 'border-line bg-cloud/40 hover:border-graphite hover:bg-cloud'
        }`}
      >
        <input {...getInputProps()} />
        {preview ? (
          <img src={preview} alt="Vista previa" className="mb-3 max-h-40 w-auto object-contain" />
        ) : (
          <div className="mb-2 grid size-12 place-items-center rounded-full bg-paper text-spark shadow-sm ring-1 ring-line">
            {busy ? <Loader2 className="size-6 animate-spin" /> : <UploadCloud className="size-6" />}
          </div>
        )}
        <p className="text-sm font-semibold">
          {busy ? 'Subiendo…' : isDragActive ? 'Suelta la imagen aquí' : preview ? 'Arrastra o haz clic para cambiarla' : 'Arrastra la imagen o haz clic para elegir'}
        </p>
        <p className="mt-1 text-xs text-graphite">JPG, PNG o WEBP, hasta 30 MB. Se optimiza sola.</p>
      </div>
      {preview && onRemove && !busy && (
        <button
          type="button"
          onClick={onRemove}
          className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-alert hover:underline"
        >
          <Trash2 className="size-4" />
          {removeLabel}
        </button>
      )}
      {fileRejections.length > 0 && (
        <p role="alert" className="mt-2 text-sm text-alert">Ese archivo no sirve: usa JPG, PNG o WEBP.</p>
      )}
    </div>
  );
}
