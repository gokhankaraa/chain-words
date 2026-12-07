import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { THEME_SCRIPT } from "@/lib/client/theme";
import "./globals.css";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Kelime Zinciri",
  description: "Her gün herkese aynı 7 harf, 60 saniye. Bu harflerle bulabildiğin kadar Türkçe kelime bul.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e6eaf0" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1022" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${barlow.variable} ${barlowCondensed.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Tema sınıfını ilk boyamadan önce uygula: açılışta yanıp sönme olmasın. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-pavement text-ink">{children}</body>
    </html>
  );
}
