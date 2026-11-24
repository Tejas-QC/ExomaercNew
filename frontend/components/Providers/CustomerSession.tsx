"use client";

import { useEffect, type ReactNode } from "react";
import { useDispatch } from "react-redux";
import { restoreCustomerSession } from "../../store/authSlice";
import type { AppDispatch } from "../../store/store";

export function CustomerSessionProvider({ children }: { children: ReactNode }) {
  const dispatch = useDispatch.withTypes<AppDispatch>()();

  useEffect(() => {
    void dispatch(restoreCustomerSession());
  }, [dispatch]);

  return children;
}
