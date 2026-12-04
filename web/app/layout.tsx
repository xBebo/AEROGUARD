import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./exhibit.css";

export const metadata: Metadata = {
  title: "AEROGUARD | Engine life explorer",
  description: "Replay FD001 test engines and compare three regression estimates of remaining useful life with the official outcome.",
};

export const viewport: Viewport = { themeColor: "#f4f2ec", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
