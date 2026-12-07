import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { THEME_SCRIPT } from "@/lib/client/theme";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Kelime Zinciri",
  description: "Her gün 7 harf, 60 saniye. Bu harflerle bulabildiğin kadar Türkçe kelime bul.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef3f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1531" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${bricolage.variable} antialiased`} suppressHydrationWarning>
      <head>
        {/* Tema sınıfını boyamadan önce uygula: açılışta yanıp sönme olmasın. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-glaze text-ink">{children}</body>
    </html>
  );
}
