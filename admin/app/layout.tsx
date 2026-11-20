import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import AuthProvider from "@/components/Providers/AuthProvider";

const siteUrl = process.env.NEXT_PUBLIC_BACKEND_URL!;

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
});

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Exomaerc | Store Administration",
  description: "Manage your Exomaerc online store, including products, orders, customers, inventory, and settings.",

  metadataBase: new URL(siteUrl),

  openGraph: {
    title: "Exomaerc | Store Administration",
    description: "Manage your Exomaerc online store, including products, orders, customers, inventory, and settings.",
    url: siteUrl,
    siteName: "Exomaerc",
    type: "website",
    images: [
      {
        url: "/images/metadata.webp",
        width: 1200,
        height: 630,
        alt: "Exomaerc | Store Administration",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Exomaerc | Store Administration",
    description: "Manage your Exomaerc online store, including products, orders, customers, inventory, and settings.",
    images: ["/images/metadata.webp"],
  },

  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/images/apple-touch-icon.png",
  },

  keywords: [
    "Exomaerc",
    "Store",
    "Admin",
    "Inventory",
    "Orders",
    "Customers",
    "Products",
    "Settings",
  ],

  alternates: {
    canonical: "/",
  },

  applicationName: "Exomaerc",

  authors: [
    {
      name: "Exomaerc",
    },
  ],

  creator: "Exomaerc",
  category: "E-Commerce",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode; }>) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased", plusJakarta.variable, geistMono.variable, "font-sans", inter.variable)}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
