"use client";

import { useApolloClient } from "@apollo/client/react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { CustomerAccount } from "../../app/(site)/account/AccountDetails";
import { CUSTOMER_ME, CUSTOMER_REFRESH } from "../../graphql/customer/accountOperations";

type CustomerSession = {
  customer: CustomerAccount | null;
  loading: boolean;
  sessionError: string;
  reloadCustomer: () => Promise<void>;
  clearCustomer: () => void;
};

const CustomerSessionContext = createContext<CustomerSession | null>(null);

export function CustomerSessionProvider({ children }: { children: ReactNode }) {
  const client = useApolloClient();
  const [customer, setCustomer] = useState<CustomerAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        let result = await client.query<{ customerMe: CustomerAccount | null }>({
          query: CUSTOMER_ME, fetchPolicy: "no-cache",
        });
        if (!active) return;
        if (!result.data?.customerMe) {
          const refreshed = await client.mutate<{ customerRefresh: boolean }>({ mutation: CUSTOMER_REFRESH });
          if (active && refreshed.data?.customerRefresh) {
            result = await client.query<{ customerMe: CustomerAccount | null }>({
              query: CUSTOMER_ME, fetchPolicy: "no-cache",
            });
          }
        }
        if (active) setCustomer(result.data?.customerMe ?? null);
      } catch (error) {
        if (active) setSessionError(error instanceof Error ? error.message : "Could not load your account.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void restoreSession();
    return () => { active = false; };
  }, [client]);

  async function reloadCustomer() {
    const result = await client.query<{ customerMe: CustomerAccount | null }>({
      query: CUSTOMER_ME, fetchPolicy: "no-cache",
    });
    setCustomer(result.data?.customerMe ?? null);
    setSessionError("");
  }

  function clearCustomer() {
    setCustomer(null);
    setSessionError("");
  }

  return (
    <CustomerSessionContext.Provider value={{ customer, loading, sessionError, reloadCustomer, clearCustomer }}>
      {children}
    </CustomerSessionContext.Provider>
  );
}

export function useCustomerSession() {
  const session = useContext(CustomerSessionContext);
  if (!session) throw new Error("CustomerSessionProvider is required.");
  return session;
}
