import type { Metadata } from "next";
import LoginPage from "./LoginPage";

export const metadata: Metadata = {
    title: "Login | Exomaerc",
    description: "Login to your Exomaerc account",
};

export default async function Page({
    searchParams,
}: {
    searchParams: Promise<{ redirect?: string }>;
}) {
    const { redirect = "/" } = await searchParams;

    return <LoginPage redirect={redirect} />;
}