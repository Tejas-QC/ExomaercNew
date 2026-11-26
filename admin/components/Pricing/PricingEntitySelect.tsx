"use client";

import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useEffect, useState } from "react";
import SelectField from "@/components/CommonComps/SelectField";

const OPTIONS = gql`
    query PricingOptions($kind: PricingOptionKind!, $search: String!, $selected: [Int!]!) {
        pricingOptions(kind: $kind, search: $search, selected: $selected) { id name }
    }
`;

export default function PricingEntitySelect({ label, kind, value, onChange, disabled = false }: {
    label: string; kind: "CUSTOMER" | "PRODUCT" | "VARIANT"; value: number | number[] | null;
    onChange: (value: number | number[] | null, options: { id: number; name: string }[]) => void; disabled?: boolean;
}) {
    const [search, setSearch] = useState("");
    const [term, setTerm] = useState("");
    useEffect(() => {
        const timer = setTimeout(() => setTerm(search.trim()), 200);
        return () => clearTimeout(timer);
    }, [search]);
    const selected = Array.isArray(value) ? value : value === null ? [] : [value];
    const result = useQuery<{ pricingOptions: { id: number; name: string }[] }>(OPTIONS, {
        variables: { kind, search: term, selected }, fetchPolicy: "no-cache",
    });
    const choices = result.data?.pricingOptions ?? result.previousData?.pricingOptions ?? [];
    const missing = selected.filter((id) => !choices.some((option) => option.id === id));
    return <SelectField label={label} value={value} disabled={disabled} isMulti={Array.isArray(value)}
        options={[...choices, ...missing.map((id) => ({ id, name: `#${id}` }))]}
        placeholder={result.loading && !choices.length ? "Loading…" : "Search or select"}
        error={result.error ? "Options could not be loaded." : ""} onSearchInput={setSearch}
        onChange={(next) => {
            if (Array.isArray(next)) onChange(next.map(Number), choices);
            else onChange(typeof next === "number" ? next : null, choices);
        }} />;
}
