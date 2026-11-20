import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./useAuth";
import { hasPermission, type Permission } from "@/utils/hasPermission";

export function usePermissionGuard(permission: Permission) {
    const router = useRouter();
    const { user, isAuthenticated, isLoading } = useAuth();


    useEffect(() => {
        if (isLoading) return;

        if (!isAuthenticated || !user) {
            router.replace("/login");
            return;
        }

        if (!hasPermission(user, permission)) {
            router.replace("/unauthorized");
        }
    }, [user, isAuthenticated, isLoading, permission, router]);

    return {
        user,
        isLoading,
        isAuthenticated,
    }
}