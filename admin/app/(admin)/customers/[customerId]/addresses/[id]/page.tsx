import { adminRecordId } from "@/utils/adminRecordId";
import CustomerAddressEditor from "../../CustomerAddressEditor";

export default async function Page({ params }: { params: Promise<{ customerId: string; id: string }> }) {
    const { customerId, id } = await params;
    return <CustomerAddressEditor customerId={adminRecordId(customerId)} id={id === "add" ? undefined : adminRecordId(id)} />;
}
