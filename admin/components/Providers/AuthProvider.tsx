"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { PersistGate } from "redux-persist/integration/react";
import { Provider } from "react-redux";
import { refreshToken } from "@/store/authSlice";
import { useAppDispatch } from "@/store/hooks";
import { persistor, store } from "@/store/store";
import { ApolloProvider } from "@apollo/client/react";
import client from "@/lib/apolloClient";
import { Toaster } from "sonner";
import { TooltipProvider } from "../ui/tooltip";

function RestoreSession({ children }: { children: ReactNode }) {
    const dispatch = useAppDispatch();
    const hasRestoredSession = useRef(false);

    useEffect(() => {
        if (hasRestoredSession.current) return;

        hasRestoredSession.current = true;
        void dispatch(refreshToken());
    }, [dispatch]);

    return <>{children}</>;
}

export default function AuthProvider({ children }: { children: ReactNode }) {
    return (
        <ApolloProvider client={client}>
            <Provider store={store}>
                <PersistGate loading={null} persistor={persistor}>
                    <RestoreSession>
                        <TooltipProvider>
                            {children}
                        </TooltipProvider>
                    </RestoreSession>
                    <Toaster
                        richColors
                        position="top-right"
                        toastOptions={{
                            duration: 4000,
                        }}
                    />
                </PersistGate>
            </Provider>
        </ApolloProvider>
    );
}