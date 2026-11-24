"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "sonner";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import { PRICING_CHOICES, PRICING_SETTINGS, SAVE_SETTINGS, SAVE_TAX, TAX_RATES } from "@/graphql/pricing/pricingOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import PricingRuleList from "./PricingRuleList";
import { ActiveField, RegionFields, type PricingChoices, type RuleRegion } from "./PricingFields";

type TaxRate = RuleRegion & { id?: number; name: string; taxClassId: number | null; percentage: string; priority: number; isActive: boolean };
const empty: TaxRate = { name: "", taxClassId: null, percentage: "", country: "", region: "", postcodePrefix: "", priority: 0, isActive: true };

export default function TaxAdmin() {
    const { user, isLoading } = usePermissionGuard(PERMISSIONS.TAX.VIEW);
    const allowed = !isLoading && hasPermission(user, PERMISSIONS.TAX.VIEW);
    const canEdit = hasPermission(user, PERMISSIONS.TAX.EDIT);
    const choices = useQuery<{ pricingChoices: PricingChoices }>(PRICING_CHOICES, { skip: !allowed, fetchPolicy: "no-cache" });
    const settings = useQuery<{ pricingSettings: { currency: string; pricesIncludeTax: boolean } }>(PRICING_SETTINGS, { skip: !allowed, fetchPolicy: "no-cache" });
    const [saveSettings, { loading }] = useMutation(SAVE_SETTINGS);
    if (!allowed) return null;
    const taxClasses = choices.data?.pricingChoices.taxClasses ?? [];
    const config = settings.data?.pricingSettings;

    return <div className="space-y-5">
        {config && <div className="grid items-end gap-4 rounded-lg border bg-background p-5 shadow-sm sm:grid-cols-2">
            <InputField label="Store currency" value={config.currency} readOnly />
            <SelectField label="Catalogue prices" value={config.pricesIncludeTax ? "inclusive" : "exclusive"} isClearable={false}
                options={[{ value: "exclusive", label: "Exclude tax" }, { value: "inclusive", label: "Include tax" }]}
                disabled={!canEdit || loading} onChange={async (value) => {
                    try {
                        await saveSettings({ variables: { value: value === "inclusive" } });
                        await settings.refetch();
                        toast.success("Pricing settings saved.");
                    } catch (error) { toast.error(getGraphQLError(error)); }
                }} />
        </div>}
        {(choices.error || settings.error) && <p role="alert" className="text-destructive">{getGraphQLError(choices.error ?? settings.error)}</p>}
        <PricingRuleList title="Taxes" description="Configure tax rates by tax class and destination." name="Tax Rate"
            query={TAX_RATES} queryKey="pricingTaxRates" mutation={SAVE_TAX} empty={empty} canEdit={canEdit}
            match={(row, search) => [row.name, row.country, row.region].some((value) => value.toLowerCase().includes(search))}
            columns={[
                { accessorKey: "name", header: "Name" },
                { id: "class", header: "Tax class", cell: ({ row }) => taxClasses.find(({ id }) => id === row.original.taxClassId)?.name ?? row.original.taxClassId },
                { accessorKey: "country", header: "Country" },
                { accessorKey: "region", header: "Region" },
                { id: "rate", header: "Rate", cell: ({ row }) => `${row.original.percentage}%` },
                { id: "active", header: "Status", cell: ({ row }) => row.original.isActive ? "Active" : "Inactive" },
            ]} toInput={({ id, name, taxClassId, percentage, country, region, postcodePrefix, priority, isActive }) =>
                ({ id, name, taxClassId, percentage: percentage.trim(), country, region, postcodePrefix, priority, isActive })}
            fields={(draft, update) => <>
                <InputField label="Name" value={draft.name} required onChange={(e) => update({ name: e.target.value })} />
                <SelectField label="Tax class" value={draft.taxClassId} required options={taxClasses}
                    onChange={(value) => update({ taxClassId: typeof value === "number" ? value : null })} />
                <InputField label="Tax rate (%)" value={draft.percentage} required onChange={(e) => update({ percentage: e.target.value })} />
                <RegionFields value={draft} onChange={update} />
                <InputField label="Priority" type="number" value={draft.priority} onChange={(e) => update({ priority: Number(e.target.value) })} />
                <ActiveField active={draft.isActive} onChange={(isActive) => update({ isActive })} />
            </>} />
    </div>;
}
