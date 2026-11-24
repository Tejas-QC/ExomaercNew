import { notFound } from "next/navigation";
import ProductEditor from "@/components/Products/ProductEditor";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (id === "add") return <ProductEditor />;
    const parsed = Number(id);
    if (!/^\d+$/.test(id) || parsed < 1 || parsed > 2147483647) notFound();
    return <ProductEditor id={parsed} />;
}
