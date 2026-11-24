"use client";

import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";

export type Choice = { id: number; name: string };
export type PricingChoices = { taxClasses: Choice[]; stockLocations: Choice[]; categories: Choice[] };
export type RuleRegion = { country: string; region: string; postcodePrefix: string };

export function RegionFields({ value, onChange }: { value: RuleRegion; onChange: (patch: Partial<RuleRegion>) => void }) {
    return <>
        <InputField label="Country code" required value={value.country} placeholder="US"
            onChange={(e) => onChange({ country: e.target.value })} />
        <InputField label="State or region code" value={value.region} placeholder="Optional, e.g. CA"
            onChange={(e) => onChange({ region: e.target.value })} />
        <InputField label="Postcode prefix" value={value.postcodePrefix} placeholder="Optional, e.g. 94"
            onChange={(e) => onChange({ postcodePrefix: e.target.value })} />
    </>;
}

export function ActiveField({ active, onChange }: { active: boolean; onChange: (active: boolean) => void }) {
    return <SelectField label="Status" value={active ? "active" : "inactive"} isClearable={false}
        options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]}
        onChange={(value) => onChange(value === "active")} />;
}

export function positiveId(value: string, label: string) {
    const id = Number(value);
    if (!/^\d+$/.test(value) || !Number.isInteger(id) || id <= 0 || id > 2_147_483_647) throw new Error(`Enter a valid ${label}.`);
    return id;
}
