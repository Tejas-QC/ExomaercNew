"use client";

import { useEffect, type ReactNode } from "react";
import { useDispatch, useSelector } from "react-redux";
import { restoreCustomerSession } from "../../store/authSlice";
import type { AppDispatch, RootState } from "../../store/store";

import { useApolloClient } from "@apollo/client/react";
import { CART, SYNC_CART } from "../store/cartOperations";

export function CustomerSessionProvider({ children }: { children: ReactNode }) {
  const dispatch = useDispatch.withTypes<AppDispatch>()();

  const client = useApolloClient();
  const customerId = useSelector((state: RootState) => state.auth.customer?.id);

  useEffect(() => {
    void dispatch(restoreCustomerSession());
  }, [dispatch]);

  useEffect(() => {
    if (customerId) {
      void client.mutate({ mutation: SYNC_CART, refetchQueries: [CART] }).catch(() => {
        // The cart page provides a retry if the merge could not be saved.
      });
    }
  }, [client, customerId]);

  return children;
}
