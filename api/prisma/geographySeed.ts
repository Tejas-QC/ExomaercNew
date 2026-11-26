import prisma from "../lib/prisma.js";
import countries from "./data/countries.json" with { type: "json" };
import states from "./data/states.json" with { type: "json" };

// Country and subdivision codes and names come from NWNT API milestone-4.
export async function seedGeography() {
    await prisma.geographyCountry.createMany({ data: countries, skipDuplicates: true });
    for (let i = 0; i < states.length; i += 500) {
        await prisma.geographyRegion.createMany({ data: states.slice(i, i + 500), skipDuplicates: true });
    }
}
