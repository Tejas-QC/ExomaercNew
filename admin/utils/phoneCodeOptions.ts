import { getCountries, getCountryCallingCode } from "libphonenumber-js/min";

const displayNames = new Intl.DisplayNames(["en"], { type: "region" });
const countriesByCode = new Map<string, string[]>();

for (const country of getCountries()) {
    const code = `+${getCountryCallingCode(country)}`;
    const countries = countriesByCode.get(code) ?? [];
    countries.push(displayNames.of(country) ?? country);
    countriesByCode.set(code, countries);
}

const options = [...countriesByCode]
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([code, countries]) => ({
        value: code,
        label: `${code} · ${countries.length > 2 ? `${countries.slice(0, 2).join(", ")} and others` : countries.join(", ")}`,
        searchText: countries.join(" "),
    }));

/** Keep existing dialing codes visible when editing legacy data. */
export function phoneCodeOptions(value: string) {
    return value && !countriesByCode.has(value)
        ? [{ value, label: value, searchText: value }, ...options]
        : options;
}
