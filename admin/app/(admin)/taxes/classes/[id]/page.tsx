import PricingSetupAdmin from "@/components/Pricing/PricingSetupAdmin";
import { adminRecordId } from "@/utils/adminRecordId";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <PricingSetupAdmin kind="taxClass" editorId={id === "add" ? "add" : adminRecordId(id)} />;
}
