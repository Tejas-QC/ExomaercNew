"use client";

import { motion, useIsPresent } from "motion/react";
import { useEffect, useId, useRef, type ReactNode } from "react";

export default function StoreDialog({ title, close, children, drawer = false }: {
  title: string; close: () => void; children: ReactNode; drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const isPresent = useIsPresent();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <motion.dialog initial="closed" animate="open" exit="closed" variants={{ closed: { opacity: 0 }, open: { opacity: 1 } }} ref={ref} data-exiting={!isPresent} aria-labelledby={titleId} className={drawer ? "store-dialog mini-cart" : "store-dialog quick-dialog"}
    onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
    <motion.div className="dialog-shell" variants={{
      closed: drawer ? { x: "100%" } : { y: 14, scale: .98 },
      open: { x: 0, y: 0, scale: 1 },
    }} >
      <div className="dialog-heading"><h2 id={titleId}>{title}</h2>
        <button className="icon-action" type="button" onClick={close} aria-label="Close">×</button>
      </div>
      {children}
    </motion.div>
  </motion.dialog>;
}
