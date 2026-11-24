"use client";

import { ApolloProvider } from "@apollo/client/react";
import { useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { createApolloClient } from "../../lib/apolloClient";
import { createStorefrontStore } from "../../store/store";

export default function StorefrontProviders({ children }: { children: ReactNode }) {
  const [client] = useState(createApolloClient);
  const [store] = useState(() => createStorefrontStore(client));
  return (
    <Provider store={store}>
      <ApolloProvider client={client}>{children}</ApolloProvider>
    </Provider>
  );
}
