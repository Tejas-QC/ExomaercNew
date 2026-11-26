"use client";

import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";

const COUNTRIES = gql`query AddressCountries { geographyCountries { code name } }`;
const REGIONS = gql`query AddressRegions($country: String!) { geographyRegions(country: $country) { code name } }`;
type Place = { code: string; name: string };

export default function AddressGeography({ countryCode = "", state = "" }: { countryCode?: string; state?: string }) {
  const [country, setCountry] = useState(countryCode);
  const [region, setRegion] = useState(state);
  const countries = useQuery<{ geographyCountries: Place[] }>(COUNTRIES);
  const subdivisions = useQuery<{ geographyRegions: Place[] }>(REGIONS, { skip: !country, variables: { country } });
  const places = countries.data?.geographyCountries ?? [];
  const options = subdivisions.loading ? [] : subdivisions.data?.geographyRegions ?? [];

  return <>
    <label>Country
      <select name="countryCode" required value={country} onChange={(event) => { setCountry(event.target.value); setRegion(""); }}>
        <option value="" disabled>{countries.loading ? "Loading countries…" : "Select country"}</option>
        {country && !places.some(({ code }) => code === country) && <option value={country}>{country}</option>}
        {places.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
      </select>
    </label>
    <label>State or region
      <select name="state" value={region} aria-disabled={!country} onChange={(event) => setRegion(event.target.value)}>
        <option value="">{subdivisions.loading ? "Loading regions…" : "Select region (optional)"}</option>
        {region && !options.some(({ name }) => name === region) && <option value={region}>{region}</option>}
        {options.map(({ code, name }) => <option key={code} value={name}>{name}</option>)}
      </select>
    </label>
    {(countries.error || subdivisions.error) && <p role="alert">Could not load all destination options.</p>}
  </>;
}
