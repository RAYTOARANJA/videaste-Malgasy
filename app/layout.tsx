import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Edit Market Pro — Secure Checkout", description: "Premium digital assets checkout" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="fr"><body>{children}</body></html>; }
