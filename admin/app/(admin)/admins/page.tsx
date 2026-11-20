import type { Metadata } from "next";
import AdminsPage from "./AdminsPage";

export const metadata: Metadata = { title: "Admins | Exomaerc" };

export default function Page() {
    return <AdminsPage />;
}
