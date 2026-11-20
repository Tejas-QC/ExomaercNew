import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CustomerAddEditPage from "./CustomerAddEditPage";

type PageProps = { params: Promise<{ customerId: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { customerId } = await params;
    return { title: `${customerId === "add" ? "Add Customer" : "Edit Customer"} | Exomaerc` };
}

export default async function Page({ params }: PageProps) {
    const { customerId } = await params;
    if (customerId === "add") return <CustomerAddEditPage />;
    const id = Number(customerId);
    if (!/^\d+$/.test(customerId) || !Number.isInteger(id) || id < 1 || id > 2147483647) notFound();
    return <CustomerAddEditPage customerId={id} />;
}
