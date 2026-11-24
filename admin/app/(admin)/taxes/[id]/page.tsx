import TaxAdmin from "@/components/Pricing/TaxAdmin";
import { adminRecordId } from "@/utils/adminRecordId";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <TaxAdmin editorId={id === "add" ? "add" : adminRecordId(id)} />;
}
