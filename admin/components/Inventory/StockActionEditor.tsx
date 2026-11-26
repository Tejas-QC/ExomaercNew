"use client";

import { useQuery } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import AddEditPageSkeleton from "@/components/Skeletons/AddEditPageSkeleton";
import type { CursorPage } from "@/graphql/catalog/catalogOperations";
import { INVENTORY_STOCK, STOCK_LOCATIONS, type StockLocation, type StockRow } from "@/graphql/inventory/inventoryOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import StockActionForm, { type StockAction } from "./StockActionForm";

const headings = { adjust: "Adjust Stock", transfer: "Transfer Stock", threshold: "Edit Low-Stock Threshold" };

export default function StockActionEditor({ locationId, variantId, action }: { locationId: number; variantId: number; action: StockAction }) {
    const permission = PERMISSIONS.INVENTORY;
    const { user, isLoading } = usePermissionGuard(permission.VIEW);
    const allowed = !isLoading && hasPermission(user, permission.VIEW) &&
        hasPermission(user, action === "transfer" ? permission.TRANSFER : permission.ADJUST);
    const locations = useQuery<{ stockLocations: StockLocation[] }>(STOCK_LOCATIONS, { skip: !allowed, fetchPolicy: "no-cache" });
    const stock = useQuery<{ inventoryStock: CursorPage<StockRow> }>(INVENTORY_STOCK, {
        skip: !allowed, fetchPolicy: "no-cache", variables: { locationId, variantId, search: "", first: 1 },
    });
    const router = useRouter();
    const back = `/inventory?locationId=${locationId}`;
    if (isLoading || locations.loading || stock.loading) return <AddEditPageSkeleton />;
    if (!allowed) return <p role="alert">You do not have permission to perform this stock action.</p>;
    if (locations.error || stock.error) return <p role="alert" className="text-destructive">{getGraphQLError(locations.error ?? stock.error)}</p>;
    const allLocations = locations.data?.stockLocations ?? [];
    const location = allLocations.find(({ id, isActive }) => id === locationId && isActive);
    const row = stock.data?.inventoryStock.data[0];
    if (!location || !row) return <p role="status">This SKU or active stock location could not be found.</p>;
    if (action === "transfer" && !allLocations.some(({ id, isActive }) => id !== locationId && isActive)) {
        return <p role="status">Stock transfer requires another active location.</p>;
    }
    const goBack = () => router.push(back);
    const title = headings[action];

    return <section className="space-y-4">
        <AdminListHeader title={title} description={`${row.productName} · ${row.sku} · ${location.name} (${location.code})`}
            breadcrumb={<Breadcrumb items={[{ label: "Inventory", href: back }, { label: title }]} />} />
        <StockActionForm row={row} action={action} location={location} locations={allLocations}
            onClose={goBack} onSaved={goBack} />
    </section>;
}
