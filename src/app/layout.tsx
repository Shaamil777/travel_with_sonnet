import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SITE_DATA } from "@/data/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: SITE_DATA.metadata.defaultTitle,
  description: SITE_DATA.metadata.defaultDescription,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-white text-black antialiased">{children}</body>
    </html>
  );
}
