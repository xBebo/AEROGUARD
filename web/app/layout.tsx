import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Noto_Kufi_Arabic } from "next/font/google";
import "./globals.css";

// Arabic typefaces, self-hosted by Next at build time; only used by RTL pages.
const arabicText = IBM_Plex_Sans_Arabic({ weight: ["400", "500", "600", "700"], subsets: ["arabic"], variable: "--font-ar", display: "swap", preload: false });
const arabicHead = Noto_Kufi_Arabic({ weight: ["500", "700"], subsets: ["arabic"], variable: "--font-ar-head", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "AEROGUARD | Engine life explorer",
  description: "Replay FD001 test engines and compare three regression estimates of remaining useful life with the official outcome.",
};

export const viewport: Viewport = { themeColor: "#0f1113", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${arabicText.variable} ${arabicHead.variable}`}>
      <body>{children}</body>
    </html>
  );
}
