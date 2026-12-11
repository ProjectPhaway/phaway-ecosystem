import { useCallback, useRef, useState } from 'react';
import { Modal } from './Modal';

interface ConfirmOptions {
  title: string;
  description?: string;
  /** Texto del boton que confirma. Default: "Quitar". */
  confirmLabel?: string;
  /** Texto del boton que cancela. Default: "Cancelar". */
  cancelLabel?: string;
}

/**
 * Reemplazo de `window.confirm` con el modal del panel.
 * Uso:
 *   const { confirm, confirmDialog } = useConfirm();
 *   if (!(await confirm({ title: '¿Quitar X?' }))) return;
 *   ...
 *   return <>{...}{confirmDialog}</>;
 */
export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback((opts: ConfirmOptions) => {
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const settle = useCallback((ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOptions(null);
  }, []);

  const close = useCallback(() => settle(false), [settle]);

  const confirmDialog = (
    <Modal
      open={options !== null}
      onClose={close}
      title={options?.title ?? ''}
      size="sm"
      dismissible
      footer={
        <>
          <button type="button" onClick={close} className="btn btn-outline">
            {options?.cancelLabel ?? 'Cancelar'}
          </button>
          <button
            type="button"
            onClick={() => settle(true)}
            className="btn border-alert bg-alert text-paper hover:opacity-90"
          >
            {options?.confirmLabel ?? 'Quitar'}
          </button>
        </>
      }
    >
      <p className="text-sm text-graphite">{options?.description ?? 'Esta acción no se puede deshacer.'}</p>
    </Modal>
  );

  return { confirm, confirmDialog };
}
