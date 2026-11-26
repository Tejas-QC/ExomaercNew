"use client";

import { MotionConfig, motion } from "motion/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function StoreMotion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ duration: .24, ease: "easeOut" }}>{children}</MotionConfig>;
}

export function PageMotion({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <motion.div key={pathname} className="store-route" initial={{ opacity: .65, y: 8 }} animate={{ opacity: 1, y: 0 }}>
    {children}
  </motion.div>;
}

export function ProductGrid({ children, identity }: { children: ReactNode; identity: string }) {
  return <motion.ul key={identity} className="shop-grid" initial={{ opacity: .6, y: 10 }} animate={{ opacity: 1, y: 0 }}>
    {children}
  </motion.ul>;
}
