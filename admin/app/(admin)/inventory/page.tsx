import InventoryList from "@/components/Inventory/InventoryList";

export const metadata = { title: "Inventory | Exomaerc" };

export default async function Page({ searchParams }: { searchParams: Promise<{ locationId?: string | string[] }> }) {
    const { locationId } = await searchParams;
    const id = typeof locationId === "string" && /^\d+$/.test(locationId) ? Number(locationId) : null;
    return <InventoryList initialLocationId={id && id <= 2_147_483_647 ? id : null} />;
}
