import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { SilenceThreeDeprecations } from "@/components/SilenceThreeDeprecations";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display", axes: ["opsz", "SOFT"] });
const body = Inter({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "SetAPlace — a 3D gratitude table",
  description:
    "Set a place at a 3D dinner table for someone you're thankful for. Tripo AI turns their photo into a figurine and your memory into objects on their plate.",
  openGraph: {
    title: "SetAPlace — a 3D gratitude table",
    description: "Set a place for someone you're thankful for, then share the table.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <SilenceThreeDeprecations />{children}</body>
    </html>
  );
}
