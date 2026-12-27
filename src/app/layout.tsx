import type { Metadata } from "next";
import { Cinzel, DM_Sans, JetBrains_Mono } from "next/font/google";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import "./globals.css";

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PoE2 GuiaBuild — Builds, Árvore de Passivas e Guias de Path of Exile 2",
    template: "%s | PoE2 GuiaBuild",
  },
  description:
    "As melhores builds de Path of Exile 2 em português (pt-BR) com nomes oficiais em inglês para Trade: League Starters, Endgame, Árvore de Passivas interativa, Gemas e Tier List do Patch 1.0.",
  keywords: [
    "Path of Exile 2",
    "PoE 2 builds",
    "PoE 2 guia pt-BR",
    "League Starter PoE 2",
    "Passive Skill Tree PoE 2",
    "Tier List PoE 2",
  ],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "PoE2 GuiaBuild",
    title: "PoE2 GuiaBuild — Builds e Guias de Path of Exile 2",
    description:
      "Builds verificadas, árvore de passivas interativa, gemas e equipamentos em pt-BR com termos oficiais em inglês para Trade.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${cinzel.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="flex min-h-screen flex-col bg-[#12121f] text-white antialiased"
      >
        <a
          href="#conteudo-principal"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#f2bf43] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#12121f] focus:shadow-lg"
        >
          Pular para o conteúdo principal
        </a>
        <SiteHeader />
        <main
          id="conteudo-principal"
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8"
        >
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
