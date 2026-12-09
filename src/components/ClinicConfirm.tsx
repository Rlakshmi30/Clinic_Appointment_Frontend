import { useEffect, useId, useRef } from "react";
import type { FormEvent, ReactNode } from "react";

interface ClinicConfirmProps {
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: (data: FormData) => void;
  onDismiss: () => void;
}

export default function ClinicConfirm({ title, children, confirmLabel, cancelLabel, onConfirm, onDismiss }: ClinicConfirmProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    cancel.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);

  function dismiss() {
    const dialog = ref.current;
    if (!dialog || dialog.dataset.closing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDismiss();
      return;
    }
    dialog.dataset.closing = "true";
    const animation = dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: "forwards" });
    void animation.finished.then(onDismiss, () => {});
  }

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ref.current?.dataset.closing) return;
    onConfirm(new FormData(event.currentTarget));
  }

  return (
    <dialog ref={ref} className="clinic-dialog" aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); dismiss(); }}
      onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
      <form onSubmit={confirm}>
        <h2 id={titleId}>{title}</h2>
        {children}
        <div className="clinic-dialog-actions">
          <button type="button" className="clinic-secondary" ref={cancel} onClick={dismiss}>{cancelLabel}</button>
          <button type="submit" className="clinic-danger-solid">{confirmLabel}</button>
        </div>
      </form>
    </dialog>
  );
}
