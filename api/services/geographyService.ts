import prisma from "../lib/prisma.js";
import regions from "../prisma/data/states.json" with { type: "json" };

const regionAliases = new Map(regions.map(({ countryCode, name, code }) => [`${countryCode}:${name.toUpperCase()}`, code.toUpperCase()]));
export const canonicalRegion = (country: string, region: string) =>
    regionAliases.get(`${country}:${region}`) ?? region;

export const geographyCountries = () => prisma.geographyCountry.findMany({ orderBy: { name: "asc" } });
export const geographyRegions = (country: string) => prisma.geographyRegion.findMany({
    where: { countryCode: country.trim().toUpperCase() }, orderBy: { name: "asc" },
});
