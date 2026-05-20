import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Voiceover Agent",
  description: "AI voice director for product demos."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
