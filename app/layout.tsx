import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import "./globals.css";

const heading = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-heading" });
const text = DM_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-text" });

export const metadata: Metadata = {
  title: "BriefReady: know what you're quoting",
  description: "Paste a client's website request. See what is confirmed, what is unclear and what is missing, and ask the questions that change your quote most.",
};
export const viewport: Viewport = { themeColor: "#2a1235" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
