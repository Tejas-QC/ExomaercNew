import { notFound } from "next/navigation";
import CatalogEditor from "@/components/Catalog/CatalogEditor";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (id === "add") return <CatalogEditor kind="category" />;
    const number = Number(id);
    if (!/^\d+$/.test(id) || number < 1 || number > 2147483647) notFound();
    return <CatalogEditor kind="category" id={number} />;
}
