"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import type { AuthState } from "@/store/authSlice";

interface UseAuthOptions {
    protectedRoute?: boolean;
}

interface UseAuthReturn {
    user: AuthState["user"];
    isAuthenticated: boolean;
    isLoading: boolean;
}

export const useAuth = ({ protectedRoute = false, }: UseAuthOptions = {}): UseAuthReturn => {
    const router = useRouter();
    const pathname = usePathname();

    const { user, status } = useAppSelector((state) => state.auth);

    useEffect(() => {
        if (status === "loading") return;

        if (protectedRoute && status === "unauthenticated") {
            router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
        }
    }, [protectedRoute, status, router, pathname]);

    return {
        user,
        isAuthenticated: status === "authenticated",
        isLoading: status === "loading",
    };
};