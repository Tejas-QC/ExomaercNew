"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { PackagePlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import { Button } from "@/components/ui/button";
import { ADJUST_STOCK, SET_VARIANT_STOCK_POLICY, VARIANT_STOCK,
    type VariantStock, type VariantStockPolicy } from "@/graphql/inventory/inventoryOperations";
import { getGraphQLError } from "@/utils/graphqlError";

const stockOptions = [
    { value: "IN_STOCK", label: "In stock when available" },
    { value: "OUT_OF_STOCK", label: "Out of stock" },
    { value: "BACKORDER", label: "Allow backorders" },
] satisfies { value: VariantStockPolicy; label: string }[];

export default function ProductVariantInventory({ variantId, canAdjust }: { variantId?: number; canAdjust: boolean }) {
    const stock = useQuery<{ variantStock: VariantStock }>(VARIANT_STOCK, {
        skip: variantId === undefined, variables: { variantId }, fetchPolicy: "no-cache",
    });
    const [adjust, { loading: adding }] = useMutation(ADJUST_STOCK);
    const [setPolicy, { loading: savingPolicy }] = useMutation(SET_VARIANT_STOCK_POLICY);
    const [locationId, setLocationId] = useState<number | null>(null);
    const [policy, changePolicy] = useState<VariantStockPolicy | null>(null);
    const [quantity, setQuantity] = useState("");
    const [operationKey, setOperationKey] = useState<string | null>(null);
    if (variantId === undefined) return <p className="text-sm text-brand-text-subtle">Save the product to manage stock for this SKU.</p>;
    if (stock.error) return <p role="alert" className="text-sm text-destructive">{getGraphQLError(stock.error)}</p>;
    const data = stock.data?.variantStock ?? stock.previousData?.variantStock;
    if (!data) return <p role="status" className="text-sm text-brand-text-subtle">Loading inventory…</p>;

    const { locations } = data;
    const location = locations.find(({ id }) => id === locationId) ?? locations.find(({ code }) => code === "MAIN") ?? locations[0];
    const count = Number(quantity);
    const busy = adding || savingPolicy || stock.loading;
    const valid = Number.isInteger(count) && count > 0 && count <= 2_147_483_647;

    async function addStock() {
        if (!canAdjust || busy || !location || !valid) return;
        const key = operationKey ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
        setOperationKey(key);
        try {
            await adjust({ variables: { input: { variantId, locationId: location.id, movementType: "RECEIPT", quantity: count, operationKey: key } } });
            setQuantity("");
            setOperationKey(null);
            toast.success("Stock added.");
            await stock.refetch();
        } catch (error) { toast.error(getGraphQLError(error)); }
    }

    async function savePolicy() {
        if (!canAdjust || busy || !policy) return;
        try {
            await setPolicy({ variables: { variantId, policy } });
            await stock.refetch();
            changePolicy(null);
            toast.success("Stock status saved.");
        } catch (error) { toast.error(getGraphQLError(error)); }
    }

    return <div className="space-y-4 rounded-lg border bg-background p-4">
        <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <SelectField label="Stock policy" value={policy ?? data.policy} options={stockOptions} isClearable={false}
                disabled={!canAdjust || busy} onChange={(value) => changePolicy(stockOptions.find((item) => item.value === value)?.value ?? null)} />
            {canAdjust && <Button type="button" variant="outline" disabled={busy || !policy || policy === data.policy}
                onClick={() => void savePolicy()}>Save status</Button>}
        </div>
        <p className="text-sm" role="status">
            Available to sell across all locations:{" "}
            <strong className={data.sellableQuantity === 0 ? "text-destructive" : "text-emerald-800"}>
                {data.sellableQuantity.toLocaleString()}
            </strong>
        </p>
        {location ? <>
            <SelectField label="Stock location" value={location.id} options={locations} isClearable={false} disabled={busy}
                onChange={(value) => { setLocationId(typeof value === "number" ? value : null); setOperationKey(null); }} />
            <p className="text-sm text-brand-text-subtle">
                On hand: {location.onHand} · Reserved: {location.reserved} · Available to sell here:{" "}
                <strong className={location.sellableQuantity === 0 ? "text-destructive" : "text-emerald-800"}>
                    {location.sellableQuantity.toLocaleString()}
                </strong>
            </p>
            {canAdjust && <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <InputField label="Quantity to receive" type="number" min={1} max={2_147_483_647} value={quantity}
                    disabled={busy} onChange={(event) => { setQuantity(event.target.value); setOperationKey(null); }} />
                <Button type="button" disabled={busy || !valid} onClick={() => void addStock()}>
                    <PackagePlus aria-hidden="true" />{adding ? "Adding stock…" : "Add Stock"}
                </Button>
            </div>}
        </> : <p className="text-sm text-brand-text-subtle">Create an active stock location before adding stock.</p>}
    </div>;
}
