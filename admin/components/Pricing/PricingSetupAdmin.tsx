"use client";

import { useQuery } from "@apollo/client/react";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import TextareaField from "@/components/CommonComps/TextareaField";
import AdminRecordEditor from "@/components/CommonComps/AdminRecordEditor";
import { MANAGED_CURRENCIES, MANAGED_TAX_CLASSES, PRICING_SETTINGS, SAVE_CURRENCY, SAVE_TAX_CLASS } from "@/graphql/pricing/pricingOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import PricingRuleList from "./PricingRuleList";
import { ActiveField } from "./PricingFields";

type Currency = { id?: number; code: string; rate: string; isActive: boolean };
type TaxClass = { id?: number; name: string; slug: string; description: string | null; isActive: boolean };
const emptyCurrency: Currency = { code: "", rate: "", isActive: true };
const emptyClass: TaxClass = { name: "", slug: "", description: "", isActive: true };
const currencyNames = new Intl.DisplayNames(["en"], { type: "currency" });
const currencyOptions = Intl.supportedValuesOf("currency").map((code) => ({ value: code, name: currencyNames.of(code) ?? code, code }));

export default function PricingSetupAdmin({ kind, editorId }: { kind: "currency" | "taxClass"; editorId?: number | "add" }) {
    const { user, isLoading } = usePermissionGuard(PERMISSIONS.TAX.VIEW);
    const allowed = !isLoading && hasPermission(user, PERMISSIONS.TAX.VIEW);
    const canEdit = hasPermission(user, PERMISSIONS.TAX.EDIT);
    const settings = useQuery<{ pricingSettings: { currency: string } }>(PRICING_SETTINGS, { skip: !allowed || kind !== "currency" });
    if (!allowed) return null;
    if (editorId !== undefined && !canEdit) return <p role="alert">You do not have permission to edit these settings.</p>;
    const id = editorId === "add" ? undefined : editorId;
    if (kind === "currency") {
        const base = settings.data?.pricingSettings.currency ?? "USD";
        if (editorId !== undefined) return <AdminRecordEditor<Currency>
            id={id} name="Currency" parentLabel="Currencies" parentHref="/currencies"
            query={MANAGED_CURRENCIES} queryKey="managedPricingCurrencies" mutation={SAVE_CURRENCY} empty={emptyCurrency}
            toInput={({ id, code, rate, isActive }) => ({ id, code, rate, isActive })}
            fields={(draft, update) => <>
                <SelectField label="Currency" required value={draft.code || null} options={currencyOptions.filter(({ value }) => value !== base)}
                    onChange={(value) => update({ code: typeof value === "string" ? value : "" })} />
                <InputField label={`Units per 1 ${base}`} value={draft.rate} required onChange={(event) => update({ rate: event.target.value })} />
                <ActiveField active={draft.isActive} onChange={(isActive) => update({ isActive })} />
            </>} />;
        return <PricingRuleList<Currency> title="Currencies" name="Currency" description={`Enable currencies and set their manual exchange rates against ${base}.`}
            query={MANAGED_CURRENCIES} queryKey="managedPricingCurrencies" base="/currencies" canEdit={canEdit}
            canEditRow={(row) => row.code !== base} match={(row, search) => row.code.toLowerCase().includes(search)}
            columns={[
                { accessorKey: "code", header: "Currency" },
                { id: "name", header: "Name", cell: ({ row }) => currencyNames.of(row.original.code) ?? row.original.code },
                { accessorKey: "rate", header: `Units per 1 ${base}` },
                { id: "status", header: "Status", cell: ({ row }) => row.original.code === base ? "Base" : row.original.isActive ? "Active" : "Inactive" },
            ]} />;
    }
    if (editorId !== undefined) return <AdminRecordEditor<TaxClass>
        id={id} name="Tax Class" parentLabel="Tax Classes" parentHref="/taxes/classes"
        query={MANAGED_TAX_CLASSES} queryKey="managedTaxClasses" mutation={SAVE_TAX_CLASS} empty={emptyClass}
        toInput={({ id, name, slug, description, isActive }) => ({ id, name, slug, description, isActive })}
        fields={(draft, update) => <>
            <InputField label="Name" required value={draft.name} onChange={(event) => update({ name: event.target.value })} />
            <InputField label="Code" value={draft.slug} placeholder="Generated from the name"
                readOnly={Boolean(draft.id && ["standard", "zero-rated"].includes(draft.slug))}
                onChange={(event) => update({ slug: event.target.value })} />
            <TextareaField label="Description" value={draft.description ?? ""} onChange={(event) => update({ description: event.target.value })} />
            <ActiveField active={draft.isActive} onChange={(isActive) => update({ isActive })} />
        </>} />;
    return <PricingRuleList<TaxClass> title="Tax Classes" name="Tax Class"
        description="Group products and shipping methods that share the same destination-based tax rules."
        query={MANAGED_TAX_CLASSES} queryKey="managedTaxClasses" base="/taxes/classes" canEdit={canEdit}
        match={(row, search) => [row.name, row.slug].some((value) => value.toLowerCase().includes(search))}
        columns={[{ accessorKey: "name", header: "Name" }, { accessorKey: "slug", header: "Code" },
            { accessorKey: "description", header: "Description" },
            { id: "status", header: "Status", cell: ({ row }) => row.original.isActive ? "Active" : "Inactive" }]} />;
}
