import type { Metadata } from "next";
import RolesPage from "./RolesPage";

export const metadata: Metadata = {
    title: "Roles | Exomaerc",
    description: "Roles for Exomaerc",
}

export default function page() {
    return (
        <RolesPage />
    )
}