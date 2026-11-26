"use client";

import { useQuery } from "@apollo/client/react";
import Link from "next/link";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import { PRICING_CHOICES, PRICING_SETTINGS, SAVE_TAX, TAX_RATES } from "@/graphql/pricing/pricingOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import PricingRuleList from "./PricingRuleList";
import AdminRecordEditor from "@/components/CommonComps/AdminRecordEditor";
import { Button } from "@/components/ui/button";
import { Settings2 } from "lucide-react";
import { ActiveField, RegionFields, type PricingChoices, type RuleRegion } from "./PricingFields";

type TaxRate = RuleRegion & { id?: number; name: string; taxClassId: number | null; percentage: string; priority: number; isActive: boolean };
const empty: TaxRate = { name: "", taxClassId: null, percentage: "", country: "", region: "", postcodePrefix: "", priority: 0, isActive: true };

export default function TaxAdmin({ editorId }: { editorId?: number | "add" }) {
    const { user, isLoading } = usePermissionGuard(PERMISSIONS.TAX.VIEW);
    const allowed = !isLoading && hasPermission(user, PERMISSIONS.TAX.VIEW);
    const canEdit = hasPermission(user, PERMISSIONS.TAX.EDIT);
    const choices = useQuery<{ pricingChoices: PricingChoices }>(PRICING_CHOICES, { skip: !allowed, fetchPolicy: "no-cache" });
    const settings = useQuery<{ pricingSettings: { currency: string; pricesIncludeTax: boolean } }>(PRICING_SETTINGS, { skip: !allowed, fetchPolicy: "no-cache" });
    if (!allowed) return null;
    const taxClasses = choices.data?.pricingChoices.taxClasses ?? [];
    const config = settings.data?.pricingSettings;

    if (editorId !== undefined) return canEdit ? <AdminRecordEditor parentLabel="Taxes" parentHref="/taxes"
        id={editorId === "add" ? undefined : editorId} name="Tax Rate"
        query={TAX_RATES} queryKey="pricingTaxRates" mutation={SAVE_TAX} empty={empty}
        toInput={({ id, name, taxClassId, percentage, country, region, postcodePrefix, priority, isActive }) =>
                ({ id, name, taxClassId, percentage: percentage.trim(), country, region, postcodePrefix, priority, isActive })}
            fields={(draft, update) => <>
                <InputField label="Name" value={draft.name} required onChange={(e) => update({ name: e.target.value })} />
                <SelectField label="Tax class" value={draft.taxClassId} required options={taxClasses}
                    onChange={(value) => update({ taxClassId: typeof value === "number" ? value : null })} />
                <InputField label="Tax rate (%)" value={draft.percentage} required onChange={(e) => update({ percentage: e.target.value })} />
                <ActiveField active={draft.isActive} onChange={(isActive) => update({ isActive })} />
                <div className="grid gap-4 rounded-md border p-4 sm:col-span-2 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                        <h2 className="font-medium">Destination</h2>
                        <p className="text-sm text-brand-text-subtle">Leave region and postcode blank to match the whole country. More specific rates take precedence within the tax class.</p>
                    </div>
                    <RegionFields value={draft} onChange={update} />
                    <InputField label="Priority" type="number" value={draft.priority} onChange={(e) => update({ priority: Number(e.target.value) })} />
                </div>
            </>} /> : <p role="alert">You do not have permission to edit tax rates.</p>;

    return <div className="space-y-4">
        {(choices.error || settings.error) && <p role="alert" className="text-destructive">{getGraphQLError(choices.error ?? settings.error)}</p>}
        <PricingRuleList title="Taxes" description="Configure tax rates by tax class and destination." name="Tax Rate"
            query={TAX_RATES} queryKey="pricingTaxRates" base="/taxes" canEdit={canEdit}
            intro={config && <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-background p-4 shadow-sm">
                <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
                    <div><dt className="text-brand-text-subtle">Store currency</dt><dd className="mt-1 font-medium">{config.currency}</dd></div>
                    <div><dt className="text-brand-text-subtle">Catalogue prices</dt><dd className="mt-1 font-medium">{config.pricesIncludeTax ? "Include tax" : "Exclude tax"}</dd></div>
                </dl>
                <div className="flex flex-wrap gap-2">
                    <Button variant="outline" nativeButton={false} render={<Link href="/taxes/classes" />}>Tax Classes</Button>
                    {canEdit && <Button variant="outline" nativeButton={false} render={<Link href="/taxes/settings" />}>
                        <Settings2 aria-hidden="true" /> Edit Tax Settings
                    </Button>}
                </div>
            </section>}
            match={(row: TaxRate, search) => [row.name, row.country, row.region, row.postcodePrefix,
                taxClasses.find(({ id }) => id === row.taxClassId)?.name ?? ""].some((value) => value.toLowerCase().includes(search))}
            columns={[
                { accessorKey: "name", header: "Name" },
                { id: "class", header: "Tax class", cell: ({ row }) => taxClasses.find(({ id }) => id === row.original.taxClassId)?.name ?? row.original.taxClassId },
                { accessorKey: "country", header: "Country" },
                { id: "destination", header: "Region / Postcode", cell: ({ row }) => [row.original.region, row.original.postcodePrefix].filter(Boolean).join(" / ") || "All" },
                { accessorKey: "priority", header: "Priority" },
                { id: "rate", header: "Rate", cell: ({ row }) => `${row.original.percentage}%` },
                { id: "active", header: "Status", cell: ({ row }) => row.original.isActive ? "Active" : "Inactive" },
            ]} />
    </div>;
}
