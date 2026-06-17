import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header/Header";
import MobileNav from "@/components/MobileNav/MobileNav";

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: "MangaRead - En Güncel Türkçe Manga Oku",
  description: "En popüler ve güncel mangaları, webtoonları ve çizgi romanları yüksek kaliteli Türkçe çevirileri ve modern, hızlı okuma arayüzü ile ücretsiz okuyun.",
  keywords: "manga oku, türkçe manga, webtoon oku, güncel manga, manga okuma sitesi",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className={`${inter.variable} ${outfit.variable}`}>
      <body>
        <Header />
        <main style={{ minHeight: "calc(100vh - var(--header-height))" }}>
          {children}
        </main>
        <MobileNav />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(
                    function(reg) {
                      // Service worker registered
                    },
                    function(err) {
                      console.warn('ServiceWorker registration failed:', err);
                    }
                  );
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
