// Job: Root layout that wraps every page in the plain placeholder shell (screens arrive in Block 3).
import type { Metadata } from "next";
import type { ReactNode } from "react";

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
