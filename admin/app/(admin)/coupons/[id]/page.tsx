import CouponAdmin from "@/components/Pricing/CouponAdmin";
import { adminRecordId } from "@/utils/adminRecordId";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <CouponAdmin editorId={id === "add" ? "add" : adminRecordId(id)} />;
}
