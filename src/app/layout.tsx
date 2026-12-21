import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Playfair_Display, Golos_Text, Caveat, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LocalStoreProvider } from "@/lib/store";

const fontSerif = Playfair_Display({
  subsets: ["latin", "cyrillic"],
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const fontSans = Golos_Text({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const fontHand = Caveat({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
  variable: "--font-hand",
  display: "swap",
});

const fontMono = IBM_Plex_Mono({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Буквица — тренажёр по русской орфографии для 6–9 классов",
  description:
    "Локальный тренажёр русской орфографии 6–9 классов: правила, упражнения в 3 режимах, тексты-диктанты, работа над ошибками и прогресс в вашем браузере (localStorage). Без базы данных и интернет-базы.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body
        className={`${fontSerif.variable} ${fontSans.variable} ${fontHand.variable} ${fontMono.variable} min-h-screen antialiased`}
      >
        <LocalStoreProvider>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
        </LocalStoreProvider>
      </body>
    </html>
  );
}
