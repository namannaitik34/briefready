import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk, Source_Serif_4 } from "next/font/google";
import "./globals.css";

/** The tool speaks in the sans. Anything a client wrote is set in the serif. */
const sans = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });
const serif = Source_Serif_4({ subsets: ["latin", "latin-ext"], variable: "--font-serif", axes: ["opsz"] });

export const metadata: Metadata = {
  title: "BriefReady: know what you're quoting",
  description: "Paste a client's website request. See what is confirmed, what is unclear and what is missing, and ask the questions that change your quote most.",
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
