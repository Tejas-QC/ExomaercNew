import type { Metadata } from "next";
import type { ReactNode } from "react";
import StorefrontProviders from "../components/Providers/StorefrontProviders";
import "./globals.css";

export const metadata: Metadata = {
  title: "Exomaerc",
  description: "Exomaerc online store",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body><StorefrontProviders>{children}</StorefrontProviders></body>
    </html>
  );
}
