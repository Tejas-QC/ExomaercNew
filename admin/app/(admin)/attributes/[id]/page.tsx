import { notFound } from "next/navigation";
import { AttributeEditor } from "@/components/Products/AttributeAdmin";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (id === "add") return <AttributeEditor />;
    const parsed = Number(id);
    if (!/^\d+$/.test(id) || parsed < 1 || parsed > 2147483647) notFound();
    return <AttributeEditor id={parsed} />;
}
