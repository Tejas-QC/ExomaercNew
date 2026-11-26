import { notFound } from "next/navigation";
import StockActionEditor from "@/components/Inventory/StockActionEditor";
import { adminRecordId } from "@/utils/adminRecordId";

export default async function Page({ params }: { params: Promise<{ locationId: string; variantId: string; action: string }> }) {
    const { locationId, variantId, action } = await params;
    if (action !== "adjust" && action !== "transfer" && action !== "threshold") notFound();
    return <StockActionEditor locationId={adminRecordId(locationId)} variantId={adminRecordId(variantId)} action={action} />;
}
