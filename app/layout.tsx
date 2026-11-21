import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "dope.security — Midnight Terminal",
  description: "Midnight terminal OS aesthetic with violet beacons and luxury editorial typography.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased overflow-hidden select-none bg-near-black text-almost-white font-whyte">
        {children}
      </body>
    </html>
  );
}
