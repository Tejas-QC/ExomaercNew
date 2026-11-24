"use client";

import { useMutation } from "@apollo/client/react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import FormActions from "@/components/CommonComps/FormActions";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import TextareaField from "@/components/CommonComps/TextareaField";
import { ADJUST_STOCK, SET_THRESHOLD, TRANSFER_STOCK, type StockLocation, type StockRow } from "@/graphql/inventory/inventoryOperations";
import { getGraphQLError } from "@/utils/graphqlError";

export type StockAction = "adjust" | "transfer" | "threshold";

const headings = { adjust: "Adjust stock", transfer: "Transfer stock", threshold: "Set low-stock threshold" };
const movementTypes = [
    { value: "OPENING", label: "Opening stock" },
    { value: "RECEIPT", label: "Receive stock" },
    { value: "ADJUSTMENT", label: "Stock correction" },
];

export default function StockActionForm({ row, action, location, locations, operationKey, onClose, onSaved }: {
    row: StockRow; action: StockAction; location: StockLocation; locations: StockLocation[];
    operationKey: string; onClose: () => void; onSaved: () => void;
}) {
    const mutation = { adjust: ADJUST_STOCK, transfer: TRANSFER_STOCK, threshold: SET_THRESHOLD }[action];
    const [save, { loading }] = useMutation(mutation);
    const [quantity, setQuantity] = useState(action === "threshold" ? String(row.lowStockThreshold ?? "") : "");
    const [kind, setKind] = useState<string | number | null>("RECEIPT");
    const [destination, setDestination] = useState<number | null>(null);
    const [reason, setReason] = useState("");
    const [reference, setReference] = useState("");
    const heading = headings[action];
    const minimum = action === "threshold" ? 0 : action === "adjust" && kind === "ADJUSTMENT" ? -2_147_483_647 : 1;
    const parsed = Number(quantity);
    const validQuantity = action === "threshold" && quantity === "" ? true :
        quantity !== "" && Number.isInteger(parsed) && parsed >= minimum && parsed <= 2_147_483_647 &&
        !(action === "adjust" && parsed === 0);
    const canSave = validQuantity && (action !== "transfer" || destination !== null) &&
        (action !== "adjust" || kind !== "ADJUSTMENT" || reason.trim().length > 0);

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading || !canSave) return;
        const variantId = row.id;
        const locationId = location.id;
        const variables = {
            adjust: { input: { variantId, locationId, movementType: kind, quantity: parsed, reason, reference, operationKey } },
            transfer: { input: { variantId, fromLocationId: locationId, toLocationId: destination, quantity: parsed, reason, operationKey } },
            threshold: { variantId, locationId, threshold: quantity === "" ? null : parsed },
        }[action];
        try {
            await save({ variables });
            toast.success({ adjust: "Stock updated.", transfer: "Stock transferred.", threshold: "Low-stock threshold updated." }[action]);
            onSaved();
        } catch (error) {
            toast.error(getGraphQLError(error));
        }
    }

    return <form onSubmit={submit} className="space-y-4 rounded-lg border bg-background p-5 shadow-sm">
        <div>
            <h2 className="text-base font-semibold">{heading}</h2>
            <p className="mt-1 text-sm text-brand-text-subtle">{row.productName} · {row.sku} · {location.name} ({location.code})</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
            {action === "adjust" && <SelectField label="Movement type" value={kind} options={movementTypes} isClearable={false} disabled={loading}
                onChange={(value) => setKind(Array.isArray(value) ? null : value)} />}
            {action === "transfer" && <SelectField label="Destination" value={destination} disabled={loading} required
                options={locations.filter(({ id, isActive }) => id !== location.id && isActive).map(({ id, name, code }) => ({ id, name, code }))}
                onChange={(value) => setDestination(typeof value === "number" ? value : null)} />}
            <InputField label={action === "threshold" ? "Low-stock threshold" : kind === "ADJUSTMENT" && action === "adjust" ? "Quantity change" : "Quantity"}
                type="number" min={minimum} max={2_147_483_647} value={quantity} disabled={loading} required={action !== "threshold"}
                placeholder={action === "threshold" ? "Blank disables the threshold" : kind === "ADJUSTMENT" && action === "adjust" ? "Example: -2 or 5" : undefined}
                onChange={(event) => setQuantity(event.target.value)} />
            {action === "adjust" && <InputField label="Reference" value={reference} disabled={loading}
                onChange={(event) => setReference(event.target.value)} />}
        </div>
        {action !== "threshold" && <TextareaField label="Reason" value={reason} disabled={loading}
            required={action === "adjust" && kind === "ADJUSTMENT"} onChange={(event) => setReason(event.target.value)} />}
        <FormActions name="Stock" submitLabel={action === "transfer" ? "Transfer Stock" : "Save"} isLoading={loading}
            submitDisabled={!canSave} onCancel={onClose} />
    </form>;
}
