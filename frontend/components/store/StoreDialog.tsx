"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

export default function StoreDialog({ title, close, children, drawer = false }: {
  title: string; close: () => void; children: ReactNode; drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={ref} aria-labelledby={titleId} className={drawer ? "store-dialog mini-cart" : "store-dialog quick-dialog"}
    onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
    <div className="dialog-shell">
      <div className="dialog-heading"><h2 id={titleId}>{title}</h2>
        <button className="icon-action" type="button" onClick={close} aria-label="Close">×</button>
      </div>
      {children}
    </div>
  </dialog>;
}
