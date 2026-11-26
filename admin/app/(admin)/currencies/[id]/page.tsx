import PricingSetupAdmin from "@/components/Pricing/PricingSetupAdmin";
import { adminRecordId } from "@/utils/adminRecordId";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <PricingSetupAdmin kind="currency" editorId={id === "add" ? "add" : adminRecordId(id)} />;
}
