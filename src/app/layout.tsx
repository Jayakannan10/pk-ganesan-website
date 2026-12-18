import type { Metadata, Viewport } from "next";
import { Fraunces, Noto_Serif_Tamil, Noto_Sans_Tamil, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import { InlineScript } from "@/components/InlineScript";
import { langBootScript } from "@/lib/lang";
import "./globals.css";

const serifEn = Fraunces({ subsets: ["latin"], axes: ["opsz", "SOFT"], style: ["normal", "italic"], variable: "--font-serif-en" });
const serifTa = Noto_Serif_Tamil({ subsets: ["tamil"], variable: "--font-serif-ta" });
const sansTa = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-sans-ta" });
const sans = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "P.K Ganesan Documentation · சொத்து ஆவண எழுத்தர் அலுவலகம், போடிநாயக்கனூர்",
  description:
    "Government-licensed deed writers in Bodinayakanur, third generation, 60 years. Sale deeds, agreements, settlement, partition, mortgage, lease, power of attorney, wills, patta transfer and EC. அரசு உரிமம் பெற்ற பத்திர எழுத்தர்கள்.",
};

export const viewport: Viewport = {
  themeColor: "#1a0b12",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: "P.K Ganesan Documentation",
  description: "Government-licensed property document writers",
  telephone: ["+919791618600", "+919245288713", "+919787052717"],
  address: {
    "@type": "PostalAddress",
    streetAddress: "Old Meenakshi Theatre Complex",
    addressLocality: "Bodinayakanur",
    addressRegion: "Tamil Nadu",
    addressCountry: "IN",
  },
  openingHours: "Mo-Sa 09:30-20:00",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ta"
      data-lang="ta"
      className={`is-loading ${serifEn.variable} ${serifTa.variable} ${sansTa.variable} ${sans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <body>
        <InlineScript html={langBootScript} />
        <noscript>
          <style>{`.loader{display:none!important}`}</style>
        </noscript>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
