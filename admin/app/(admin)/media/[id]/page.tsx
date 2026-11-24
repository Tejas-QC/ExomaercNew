import { notFound } from "next/navigation";
import MediaEditor from "@/components/Catalog/MediaEditor";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (id === "add") return <MediaEditor />;
    const number = Number(id);
    if (!/^\d+$/.test(id) || number < 1 || number > 2147483647) notFound();
    return <MediaEditor id={number} />;
}
