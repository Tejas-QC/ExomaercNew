import StockLocations from "@/components/Inventory/StockLocations";
import { adminRecordId } from "@/utils/adminRecordId";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <StockLocations editorId={id === "add" ? "add" : adminRecordId(id)} />;
}
