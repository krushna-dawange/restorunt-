import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "restorunt — Hospitality OS",
  description:
    "Multi-tenant hospitality operating system for restaurants and hotels: POS, kitchen, QR ordering, inventory and hotel front desk.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
