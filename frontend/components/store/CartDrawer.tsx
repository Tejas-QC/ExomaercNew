"use client";

import { AnimatePresence } from "motion/react";

import { createContext, useContext, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import CartPage from "./CartPage";
import StoreDialog from "./StoreDialog";

const OpenCart = createContext<() => void>(() => {});

export function useOpenCart() {
  return useContext(OpenCart);
}

export function CartDrawerProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  function close() { setOpenedOn(null); }

  return <OpenCart.Provider value={() => setOpenedOn(pathname)}>
    {children}
    <AnimatePresence>
    {openedOn === pathname && <StoreDialog title="Your bag" close={close} drawer>
      <CartPage drawer close={close} />
    </StoreDialog>}
    </AnimatePresence>
  </OpenCart.Provider>;
}
