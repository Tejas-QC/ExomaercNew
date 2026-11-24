"use client";

import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import TextareaField from "@/components/CommonComps/TextareaField";
import { Button } from "@/components/ui/button";
import { PRICING_CHOICES, SAVE_METHOD, SAVE_ZONE, SHIPPING_METHODS, SHIPPING_ZONES } from "@/graphql/pricing/pricingOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import PricingRuleList from "./PricingRuleList";
import { ActiveField, type PricingChoices, type RuleRegion } from "./PricingFields";

type Zone = { id?: number; name: string; priority: number; isActive: boolean; regions: RuleRegion[]; regionText?: string };
type Tier = { minWeightG: number; maxWeightG: number | null; fee: string };
type Method = { id?: number; shippingZoneId: number | null; name: string; type: "FLAT" | "FREE" | "WEIGHT" | "PICKUP";
    fee: string; minimumSpend: string | null; taxClassId: number | null; pickupStockLocationId: number | null;
    pickupCountry: string | null; pickupRegion: string | null; pickupPostcode: string | null; sortOrder: number;
    isActive: boolean; tiers: Tier[]; tierText?: string };
const emptyZone: Zone = { name: "", priority: 0, isActive: true, regions: [] };
const emptyMethod: Method = { shippingZoneId: null, name: "", type: "FLAT", fee: "0", minimumSpend: null, taxClassId: null,
    pickupStockLocationId: null, pickupCountry: null, pickupRegion: null, pickupPostcode: null, sortOrder: 0, isActive: true, tiers: [] };
const methodTypes = [
    { value: "FLAT", label: "Flat rate" }, { value: "FREE", label: "Free shipping" },
    { value: "WEIGHT", label: "Weight-based" }, { value: "PICKUP", label: "Pickup" },
];
const numericId = (value: unknown) => typeof value === "number" ? value : null;
const csvLines = (value: string) => value.split(/\r?\n/).filter((line) => line.trim()).map((line) => line.split(",").map((entry) => entry.trim()));
function regions(zone: Zone) {
    if (zone.regionText === undefined) return zone.regions.map(({ country, region, postcodePrefix }) => ({ country, region, postcodePrefix }));
    return csvLines(zone.regionText).map(([country, region = "", postcodePrefix = "", extra]) => {
        if (!country || extra !== undefined) throw new Error("Enter destination rules as country, region, postcode prefix.");
        return { country, region, postcodePrefix };
    });
}
function tiers(method: Method) {
    if (method.type !== "WEIGHT") return [];
    if (method.tierText === undefined) return method.tiers.map(({ minWeightG, maxWeightG, fee }) => ({ minWeightG, maxWeightG, fee }));
    return csvLines(method.tierText).map(([min, max, fee, extra]) => {
        if (!/^\d+$/.test(min) || max === undefined || (max && !/^\d+$/.test(max)) || !fee || extra !== undefined) {
            throw new Error("Enter each weight tier as minimum grams, maximum grams, fee.");
        }
        return { minWeightG: Number(min), maxWeightG: max ? Number(max) : null, fee };
    });
}

export default function ShippingAdmin() {
    const { user, isLoading } = usePermissionGuard(PERMISSIONS.SHIPPING.VIEW);
    const allowed = !isLoading && hasPermission(user, PERMISSIONS.SHIPPING.VIEW);
    const canEdit = hasPermission(user, PERMISSIONS.SHIPPING.EDIT);
    const [tab, setTab] = useState<"zones" | "methods">("zones");
    const choices = useQuery<{ pricingChoices: PricingChoices }>(PRICING_CHOICES, { skip: !allowed || tab !== "methods", fetchPolicy: "no-cache" });
    const zones = useQuery<{ pricingShippingZones: Zone[] }>(SHIPPING_ZONES, { skip: !allowed || tab !== "methods", fetchPolicy: "no-cache" });
    if (!allowed) return null;
    const zoneOptions = zones.data?.pricingShippingZones ?? [];
    return <div className="space-y-4">
        <nav aria-label="Shipping settings" className="flex gap-2 rounded-lg border bg-background p-1.5">
            {(["zones", "methods"] as const).map((item) => <Button key={item} type="button" size="sm" variant={tab === item ? "secondary" : "ghost"}
                aria-pressed={tab === item} onClick={() => setTab(item)}>{item === "zones" ? "Shipping Zones" : "Shipping Methods"}</Button>)}
        </nav>
        {tab === "zones" ? <PricingRuleList key="zones" title="Shipping Zones" description="Group delivery destinations by country, region, or postcode." name="Zone"
            query={SHIPPING_ZONES} queryKey="pricingShippingZones" mutation={SAVE_ZONE} empty={emptyZone} canEdit={canEdit}
            match={(row, search) => row.name.toLowerCase().includes(search)}
            columns={[
                { accessorKey: "name", header: "Name" }, { accessorKey: "priority", header: "Priority" },
                { id: "rules", header: "Destinations", cell: ({ row }) => row.original.regions.length },
                { id: "active", header: "Status", cell: ({ row }) => row.original.isActive ? "Active" : "Inactive" },
            ]} toInput={(draft) => ({ id: draft.id, name: draft.name, priority: draft.priority, isActive: draft.isActive, regions: regions(draft) })}
            fields={(draft, update) => <>
                <InputField label="Name" value={draft.name} required onChange={(e) => update({ name: e.target.value })} />
                <InputField label="Priority" type="number" value={draft.priority} onChange={(e) => update({ priority: Number(e.target.value) })} />
                <ActiveField active={draft.isActive} onChange={(isActive) => update({ isActive })} />
                <div className="sm:col-span-2">
                    <TextareaField label="Destination rules" required
                        value={draft.regionText ?? draft.regions.map((r) => [r.country, r.region, r.postcodePrefix].join(",")).join("\n")}
                        placeholder={"US\nUS,CA\nUS,NY,100"} onChange={(e) => update({ regionText: e.target.value })} />
                    <p className="mt-1 text-sm text-brand-text-subtle">One rule per line. Enter country code, optional region code, and optional postcode prefix.</p>
                </div>
            </>} /> : <>
            {(choices.error || zones.error) && <p role="alert" className="text-destructive">{getGraphQLError(choices.error ?? zones.error)}</p>}
            <PricingRuleList key="methods" title="Shipping Methods" description="Set delivery or pickup fees and eligibility." name="Method"
                query={SHIPPING_METHODS} queryKey="pricingShippingMethods" mutation={SAVE_METHOD} empty={emptyMethod} canEdit={canEdit}
                match={(row, search) => row.name.toLowerCase().includes(search)}
                columns={[
                    { accessorKey: "name", header: "Name" },
                    { id: "zone", header: "Zone", cell: ({ row }) => zoneOptions.find(({ id }) => id === row.original.shippingZoneId)?.name },
                    { id: "type", header: "Type", cell: ({ row }) => methodTypes.find(({ value }) => value === row.original.type)?.label },
                    { id: "fee", header: "Fee", cell: ({ row }) => row.original.type === "WEIGHT" ? "By weight" : row.original.fee },
                    { id: "active", header: "Status", cell: ({ row }) => row.original.isActive ? "Active" : "Inactive" },
                ]} toInput={(draft) => ({
                    id: draft.id, name: draft.name, shippingZoneId: draft.shippingZoneId, type: draft.type, fee: draft.fee.trim(),
                    minimumSpend: draft.minimumSpend?.trim() || null, taxClassId: draft.taxClassId, sortOrder: draft.sortOrder, isActive: draft.isActive,
                    pickupStockLocationId: draft.pickupStockLocationId, pickupCountry: draft.pickupCountry,
                    pickupRegion: draft.pickupRegion, pickupPostcode: draft.pickupPostcode, tiers: tiers(draft),
                })}
                fields={(draft, update) => <>
                    <InputField label="Name" value={draft.name} required onChange={(e) => update({ name: e.target.value })} />
                    <SelectField label="Shipping zone" required value={draft.shippingZoneId} options={zoneOptions}
                        onChange={(value) => update({ shippingZoneId: numericId(value) })} />
                    <SelectField label="Method type" value={draft.type} options={methodTypes} isClearable={false}
                        onChange={(value) => { const type = methodTypes.find((option) => option.value === value)?.value as Method["type"] | undefined; if (type) update({ type }); }} />
                    <SelectField label="Tax class" value={draft.taxClassId} placeholder="No tax class" options={choices.data?.pricingChoices.taxClasses}
                        onChange={(value) => update({ taxClassId: numericId(value) })} />
                    {(draft.type === "FLAT" || draft.type === "PICKUP") && <InputField label="Fee" value={draft.fee} onChange={(e) => update({ fee: e.target.value })} />}
                    <InputField label="Minimum merchandise spend" value={draft.minimumSpend ?? ""} onChange={(e) => update({ minimumSpend: e.target.value })} />
                    <InputField label="Sort order" type="number" value={draft.sortOrder} onChange={(e) => update({ sortOrder: Number(e.target.value) })} />
                    <ActiveField active={draft.isActive} onChange={(isActive) => update({ isActive })} />
                    {draft.type === "PICKUP" && <>
                        <SelectField label="Pickup location" required value={draft.pickupStockLocationId} options={choices.data?.pricingChoices.stockLocations}
                            onChange={(value) => update({ pickupStockLocationId: numericId(value) })} />
                        <InputField label="Pickup country code" required value={draft.pickupCountry ?? ""} onChange={(e) => update({ pickupCountry: e.target.value })} />
                        <InputField label="Pickup region code" value={draft.pickupRegion ?? ""} onChange={(e) => update({ pickupRegion: e.target.value })} />
                        <InputField label="Pickup postcode" value={draft.pickupPostcode ?? ""} onChange={(e) => update({ pickupPostcode: e.target.value })} />
                    </>}
                    {draft.type === "WEIGHT" && <div className="sm:col-span-2">
                        <TextareaField label="Weight tiers" required
                            value={draft.tierText ?? draft.tiers.map((tier) => [tier.minWeightG, tier.maxWeightG, tier.fee].join(",")).join("\n")}
                            placeholder={"0,1000,5.00\n1000,,10.00"} onChange={(e) => update({ tierText: e.target.value })} />
                        <p className="mt-1 text-sm text-brand-text-subtle">One tier per line. Enter minimum grams, exclusive maximum grams, and fee. A blank maximum means no upper limit.</p>
                    </div>}
                </>} />
        </>}
    </div>;
}
