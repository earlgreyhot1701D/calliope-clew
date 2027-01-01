// Job: Root layout that loads the global styles and sets the page language for every screen.
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Calliope Clew",
  description: "Remembers every talk you give, so the next one lands.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}