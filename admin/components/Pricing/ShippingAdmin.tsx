"use client";

import { useQuery } from "@apollo/client/react";
import { Map, Plus, Trash2, Truck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import GeographySelect from "@/components/CommonComps/GeographySelect";
import { formatMoney } from "@/utils/formatMoney";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import { Button } from "@/components/ui/button";
import { PRICING_CHOICES, SAVE_METHOD, SAVE_ZONE, SHIPPING_METHODS, SHIPPING_ZONES } from "@/graphql/pricing/pricingOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import PricingRuleList from "./PricingRuleList";
import AdminRecordEditor from "@/components/CommonComps/AdminRecordEditor";
import { ActiveField, RegionFields, type PricingChoices, type RuleRegion } from "./PricingFields";

type Zone = { id?: number; name: string; priority: number; isActive: boolean; regions: RuleRegion[] };
type Tier = { minWeightG: number; maxWeightG: number | null; fee: string };
type Method = { id?: number; shippingZoneId: number | null; name: string; type: "FLAT" | "FREE" | "WEIGHT" | "PICKUP";
    fee: string; minimumSpend: string | null; taxClassId: number | null; pickupStockLocationId: number | null;
    pickupCountry: string | null; pickupRegion: string | null; pickupPostcode: string | null; sortOrder: number;
    isActive: boolean; tiers: Tier[] };
const emptyRegion = { country: "", region: "", postcodePrefix: "" };
const emptyZone: Zone = { name: "", priority: 0, isActive: true, regions: [emptyRegion] };
const emptyMethod: Method = { shippingZoneId: null, name: "", type: "FLAT", fee: "0", minimumSpend: null, taxClassId: null,
    pickupStockLocationId: null, pickupCountry: null, pickupRegion: null, pickupPostcode: null, sortOrder: 0, isActive: true, tiers: [] };
const methodTypes = [
    { value: "FLAT", label: "Flat rate" }, { value: "FREE", label: "Free shipping" },
    { value: "WEIGHT", label: "Weight-based" }, { value: "PICKUP", label: "Pickup" },
] satisfies { value: Method["type"]; label: string }[];
const numericId = (value: unknown) => typeof value === "number" ? value : null;
const replaceAt = <T,>(rows: T[], at: number, patch: Partial<T>) => rows.map((row, index) => index === at ? { ...row, ...patch } : row);
const ruleLabel = (rule: RuleRegion) => [rule.country, rule.region, rule.postcodePrefix ? `${rule.postcodePrefix}*` : ""].filter(Boolean).join(" · ");

function RemoveRule({ name, disabled, onRemove }: { name: string; disabled?: boolean; onRemove: () => void }) {
    const [confirming, setConfirming] = useState(false);
    return <>
        <Button type="button" variant="destructive" size="icon" aria-label={`Remove ${name}`} disabled={disabled}
            onClick={() => setConfirming(true)}><Trash2 aria-hidden="true" /></Button>
        {confirming && <DeleteAlertModal isOpen name={name} action="Remove"
            description="This rule will be removed when you save."
            onClose={() => setConfirming(false)} onConfirm={onRemove} />}
    </>;
}

function ShippingTabs({ tab }: { tab: "zones" | "methods" }) {
    return <nav aria-label="Shipping settings" className="flex flex-wrap gap-2 rounded-lg border bg-background p-2">
        {[{ id: "zones", href: "/shipping", label: "Shipping Zones", icon: Map },
          { id: "methods", href: "/shipping/methods", label: "Shipping Methods", icon: Truck }].map(({ id, href, label, icon: Icon }) =>
            <Button key={id} nativeButton={false} render={<Link href={href} />} size="sm" variant="ghost"
                className={tab === id ? "bg-brand-blue/10 text-brand-blue-dark" : undefined}
                aria-current={tab === id ? "page" : undefined}><Icon aria-hidden="true" />{label}</Button>)}
    </nav>;
}

export default function ShippingAdmin({ tab = "zones", editorId }: { tab?: "zones" | "methods"; editorId?: number | "add" }) {
    const { user, isLoading } = usePermissionGuard(PERMISSIONS.SHIPPING.VIEW);
    const allowed = !isLoading && hasPermission(user, PERMISSIONS.SHIPPING.VIEW);
    const canEdit = hasPermission(user, PERMISSIONS.SHIPPING.EDIT);
    const choices = useQuery<{ pricingChoices: PricingChoices }>(PRICING_CHOICES, {
        skip: !allowed || tab !== "methods" || editorId === undefined || !canEdit, fetchPolicy: "no-cache",
    });
    const zones = useQuery<{ pricingShippingZones: Zone[] }>(SHIPPING_ZONES, { skip: !allowed || tab !== "methods", fetchPolicy: "no-cache" });
    if (!allowed) return null;
    const zoneOptions = zones.data?.pricingShippingZones ?? [];
    const id = editorId === "add" ? undefined : editorId;

    if (editorId !== undefined) {
        if (!canEdit) return <p role="alert">You do not have permission to edit shipping.</p>;
        if (tab === "zones") return <AdminRecordEditor parentLabel="Shipping Zones" parentHref="/shipping" id={id} name="Shipping Zone"
            query={SHIPPING_ZONES} queryKey="pricingShippingZones" mutation={SAVE_ZONE} empty={emptyZone}
            toInput={(draft) => ({ id: draft.id, name: draft.name, priority: draft.priority, isActive: draft.isActive,
                regions: draft.regions.map(({ country, region, postcodePrefix }) => ({ country, region, postcodePrefix })) })}
            fields={(draft, update) => <>
                <InputField label="Name" value={draft.name} required onChange={(e) => update({ name: e.target.value })} />
                <InputField label="Priority" type="number" value={draft.priority} onChange={(e) => update({ priority: Number(e.target.value) })} />
                <ActiveField active={draft.isActive} onChange={(isActive) => update({ isActive })} />
                <div className="space-y-3 sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div><h2 className="font-medium">Destinations</h2><p className="text-sm text-brand-text-subtle">Leave state and postcode blank to cover the whole country. More specific zones take precedence.</p></div>
                        <Button type="button" variant="outline" size="sm" disabled={draft.regions.length >= 100}
                            onClick={() => update({ regions: [...draft.regions, emptyRegion] })}><Plus aria-hidden="true" /> Add Destination</Button>
                    </div>
                    {draft.regions.map((region, index) => <div key={index} className="grid items-end gap-3 rounded-md border p-3 sm:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
                        <RegionFields value={region} onChange={(patch) => update({ regions: replaceAt(draft.regions, index, patch) })} />
                        <RemoveRule name={`destination ${index + 1}`} disabled={draft.regions.length === 1}
                            onRemove={() => update({ regions: draft.regions.filter((_, i) => i !== index) })} />
                    </div>)}
                </div>
            </>} />;
        return <>
            {(choices.error || zones.error) && <p role="alert" className="text-destructive">{getGraphQLError(choices.error ?? zones.error)}</p>}
            <AdminRecordEditor parentLabel="Shipping Methods" parentHref="/shipping/methods" id={id} name="Shipping Method"
                query={SHIPPING_METHODS} queryKey="pricingShippingMethods" mutation={SAVE_METHOD} empty={emptyMethod}
                toInput={(draft) => ({
                    id: draft.id, name: draft.name, shippingZoneId: draft.shippingZoneId, type: draft.type, fee: draft.fee.trim(),
                    minimumSpend: draft.minimumSpend?.trim() || null, taxClassId: draft.taxClassId, sortOrder: draft.sortOrder, isActive: draft.isActive,
                    pickupStockLocationId: draft.pickupStockLocationId, pickupCountry: draft.pickupCountry,
                    pickupRegion: draft.pickupRegion, pickupPostcode: draft.pickupPostcode,
                    tiers: draft.type === "WEIGHT" ? draft.tiers.map(({ minWeightG, maxWeightG, fee }) => ({ minWeightG, maxWeightG, fee: fee.trim() })) : [],
                })}
                fields={(draft, update) => <>
                    {zoneOptions.length === 0 && !zones.loading && <p className="text-sm text-brand-text-subtle sm:col-span-2">
                        <Link href="/shipping/zones/add" className="text-brand-blue-dark underline">Add a shipping zone</Link> before saving a method.
                    </p>}
                    <InputField label="Name" value={draft.name} required onChange={(e) => update({ name: e.target.value })} />
                    <SelectField label="Shipping zone" required value={draft.shippingZoneId} options={zoneOptions}
                        onChange={(value) => update({ shippingZoneId: numericId(value) })} />
                    <SelectField label="Method type" value={draft.type} options={methodTypes} isClearable={false}
                        onChange={(value) => { const type = methodTypes.find((option) => option.value === value)?.value; if (type) update({ type }); }} />
                    <SelectField label="Tax class" value={draft.taxClassId} placeholder="No tax class" options={choices.data?.pricingChoices.taxClasses}
                        onChange={(value) => update({ taxClassId: numericId(value) })} />
                    {(draft.type === "FLAT" || draft.type === "PICKUP") && <InputField label="Fee (USD)" value={draft.fee} onChange={(e) => update({ fee: e.target.value })} />}
                    <InputField label="Minimum merchandise spend (USD)" value={draft.minimumSpend ?? ""} onChange={(e) => update({ minimumSpend: e.target.value })} />
                    <InputField label="Sort order" type="number" value={draft.sortOrder} onChange={(e) => update({ sortOrder: Number(e.target.value) })} />
                    <ActiveField active={draft.isActive} onChange={(isActive) => update({ isActive })} />
                    {draft.type === "PICKUP" && <>
                        <SelectField label="Pickup location" required value={draft.pickupStockLocationId} options={choices.data?.pricingChoices.stockLocations}
                            onChange={(value) => update({ pickupStockLocationId: numericId(value) })} />
                        <GeographySelect prefix="Pickup " country={draft.pickupCountry ?? ""} region={draft.pickupRegion ?? ""}
                            onChange={(pickupCountry, pickupRegion) => update({ pickupCountry, pickupRegion })} />
                        <InputField label="Pickup postcode" value={draft.pickupPostcode ?? ""} onChange={(e) => update({ pickupPostcode: e.target.value })} />
                    </>}
                    {draft.type === "WEIGHT" && <div className="space-y-3 sm:col-span-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div><h2 className="font-medium">Weight tiers</h2><p className="text-sm text-brand-text-subtle">Maximum weight is exclusive. Leave it blank for an open-ended tier.</p></div>
                            <Button type="button" variant="outline" size="sm" disabled={draft.tiers.length >= 50}
                                onClick={() => update({ tiers: [...draft.tiers, { minWeightG: 0, maxWeightG: null, fee: "" }] })}><Plus aria-hidden="true" /> Add Weight Tier</Button>
                        </div>
                        {draft.tiers.map((tier, index) => <div key={index} className="grid items-end gap-3 rounded-md border p-3 sm:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
                            <InputField label="Minimum (g)" required type="number" min={0} value={tier.minWeightG}
                                onChange={(e) => update({ tiers: replaceAt(draft.tiers, index, { minWeightG: Number(e.target.value) }) })} />
                            <InputField label="Maximum (g)" type="number" min={1} value={tier.maxWeightG ?? ""}
                                onChange={(e) => update({ tiers: replaceAt(draft.tiers, index, { maxWeightG: e.target.value ? Number(e.target.value) : null }) })} />
                            <InputField label="Fee (USD)" required value={tier.fee}
                                onChange={(e) => update({ tiers: replaceAt(draft.tiers, index, { fee: e.target.value }) })} />
                            <RemoveRule name={`weight tier ${index + 1}`}
                                onRemove={() => update({ tiers: draft.tiers.filter((_, i) => i !== index) })} />
                        </div>)}
                    </div>}
                </>} />
        </>;
    }

    const intro = <ShippingTabs tab={tab} />;
    if (tab === "zones") return <PricingRuleList<Zone> title="Shipping Zones" description="Group delivery destinations by country, region, or postcode."
        name="Shipping Zone" query={SHIPPING_ZONES} queryKey="pricingShippingZones" base="/shipping/zones" intro={intro} canEdit={canEdit}
        match={(row, search) => [row.name, ...row.regions.map(ruleLabel)].some((value) => value.toLowerCase().includes(search))}
        columns={[
            { accessorKey: "name", header: "Name" },
            { id: "rules", header: "Destinations", cell: ({ row: { original } }) => <span className="block max-w-72 whitespace-normal">
                {original.regions.slice(0, 3).map(ruleLabel).join(", ")}{original.regions.length > 3 && ` +${original.regions.length - 3} more`}
            </span> },
            { accessorKey: "priority", header: "Priority" },
            { id: "active", header: "Status", cell: ({ row }) => row.original.isActive ? "Active" : "Inactive" },
        ]} />;
    return <PricingRuleList<Method> title="Shipping Methods" description="Set delivery or pickup fees and eligibility."
        name="Shipping Method" query={SHIPPING_METHODS} queryKey="pricingShippingMethods" base="/shipping/methods" intro={intro} canEdit={canEdit}
        match={(row, search) => row.name.toLowerCase().includes(search)}
        columns={[
            { accessorKey: "name", header: "Name" },
            { id: "zone", header: "Zone", cell: ({ row }) => zoneOptions.find(({ id }) => id === row.original.shippingZoneId)?.name ?? "—" },
            { id: "type", header: "Type", cell: ({ row }) => methodTypes.find(({ value }) => value === row.original.type)?.label },
            { id: "fee", header: "Fee", cell: ({ row }) => row.original.type === "WEIGHT" ? "By weight" : formatMoney(row.original.fee, "USD") },
            { id: "min", header: "Minimum spend", cell: ({ row }) => row.original.minimumSpend === null ? "—" : formatMoney(row.original.minimumSpend, "USD") },
            { id: "active", header: "Status", cell: ({ row }) => row.original.isActive ? "Active" : "Inactive" },
        ]} />;
}
