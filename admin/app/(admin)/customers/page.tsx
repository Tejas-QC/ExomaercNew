import type { Metadata } from "next";
import CustomersPage from "./CustomersPage";

export const metadata: Metadata = { title: "Customers | Exomaerc" };

export default function Page() {
    return <CustomersPage />;
}
