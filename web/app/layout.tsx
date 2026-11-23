import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Bebas_Neue, Libre_Caslon_Text, Montserrat } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { StoreHydrator } from "@/components/StoreHydrator";
import { Assistant } from "@/components/assistant/Assistant";

const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const barlow = Barlow_Condensed({ variable: "--font-barlow", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const bebas = Bebas_Neue({ variable: "--font-bebas", subsets: ["latin"], weight: "400" });
const caslon = Libre_Caslon_Text({ variable: "--font-caslon", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: { default: "RE Gear Store (demo)", template: "%s | RE Gear Store (demo)" },
  description: "Concept store for riding gear, apparel and accessories with an AI gear guide. Demo only - fictional products and prices.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#1c1c1c" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${montserrat.variable} ${barlow.variable} ${bebas.variable} ${caslon.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only z-50 bg-white p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <Assistant />
        <StoreHydrator />
      </body>
    </html>
  );
}
