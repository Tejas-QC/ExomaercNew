"use client";

import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import SelectField from "./SelectField";

const COUNTRIES = gql`query GeographyCountries { geographyCountries { code name } }`;
const REGIONS = gql`query GeographyRegions($country: String!) { geographyRegions(country: $country) { code name } }`;
type Place = { code: string; name: string };

export default function GeographySelect({ country, region, onChange, prefix = "", disabled = false, countryError = "", useRegionName = false }: {
    country: string; region: string; onChange: (country: string, region: string) => void;
    prefix?: string; disabled?: boolean; countryError?: string; useRegionName?: boolean;
}) {
    const countries = useQuery<{ geographyCountries: Place[] }>(COUNTRIES);
    const states = useQuery<{ geographyRegions: Place[] }>(REGIONS, { skip: !country, variables: { country } });
    const countryOptions = countries.data?.geographyCountries ?? [];
    const stateOptions = states.loading ? [] : states.data?.geographyRegions ?? [];
    function options(places: Place[], selected: string, useName = false) {
        const rows = places.map(({ code, name }) => ({ value: useName ? name : code, name, code }));
        return selected && !rows.some(({ value }) => value === selected)
            ? [...rows, { value: selected, name: selected, code: "" }] : rows;
    }
    return <>
        <SelectField label={`${prefix}Country`} value={country || null} required
            disabled={disabled || countries.loading} error={countryError || (countries.error ? "Countries could not be loaded." : "")}
            options={options(countryOptions, country)} placeholder="Select country"
            onChange={(value) => onChange(typeof value === "string" ? value : "", "")} />
        <SelectField label={`${prefix}State / Region`} value={region || null}
            disabled={disabled || !country || states.loading} error={states.error ? "Regions could not be loaded." : ""}
            options={options(stateOptions, region, useRegionName)} placeholder={country && !states.loading && !stateOptions.length ? "No regions listed" : "Select region (optional)"}
            onChange={(value) => onChange(country, typeof value === "string" ? value : "")} />
    </>;
}
