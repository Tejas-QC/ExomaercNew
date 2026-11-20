import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminAddEditPage from "./AdminAddEditPage";

type PageProps = { params: Promise<{ adminId: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { adminId } = await params;
    return { title: `${adminId === "add" ? "Add Admin" : "Edit Admin"} | Exomaerc` };
}

export default async function Page({ params }: PageProps) {
    const { adminId } = await params;
    if (adminId === "add") return <AdminAddEditPage />;

    const id = Number(adminId);
    if (!/^\d+$/.test(adminId) || !Number.isInteger(id) || id < 1 || id > 2147483647) {
        notFound();
    }
    return <AdminAddEditPage adminId={id} />;
}
