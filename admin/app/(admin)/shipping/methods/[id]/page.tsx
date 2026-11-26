import ShippingAdmin from "@/components/Pricing/ShippingAdmin";
import { adminRecordId } from "@/utils/adminRecordId";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <ShippingAdmin tab="methods" editorId={id === "add" ? "add" : adminRecordId(id)} />;
}
