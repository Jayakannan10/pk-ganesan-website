import type { Metadata, Viewport } from "next";
import { Fraunces, Noto_Serif_Tamil, Noto_Sans_Tamil, Manrope, IBM_Plex_Mono } from "next/font/google";
import { InlineScript } from "@/components/InlineScript";
import { langBootScript } from "@/lib/lang";
import { jsonLd, seoDescription, seoKeywords, seoTitle, siteName, siteUrl } from "@/lib/seo";
import "./globals.css";

const serifEn = Fraunces({ subsets: ["latin"], axes: ["opsz", "SOFT"], style: ["normal", "italic"], variable: "--font-serif-en" });
const serifTa = Noto_Serif_Tamil({ subsets: ["tamil"], variable: "--font-serif-ta" });
const sansTa = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-sans-ta" });
const sans = Manrope({ subsets: ["latin"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: seoTitle,
    template: `%s | ${siteName}`,
  },
  description: seoDescription,
  applicationName: siteName,
  authors: [{ name: "P.K Ganesan", url: siteUrl }],
  creator: siteName,
  publisher: siteName,
  keywords: seoKeywords,
  alternates: {
    canonical: siteUrl,
    languages: { "ta-IN": siteUrl, "en-IN": siteUrl },
  },
  openGraph: {
    type: "website",
    locale: "ta_IN",
    alternateLocale: ["en_IN"],
    url: siteUrl,
    siteName,
    title: seoTitle,
    description: seoDescription,
    images: [{ url: "/images/pk-ganesan.png", alt: "P.K Ganesan, licensed deed writer in Bodinayakanur" }],
  },
  twitter: {
    card: "summary_large_image",
    title: seoTitle,
    description: seoDescription,
    images: ["/images/pk-ganesan.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  category: "legal services",
  other: {
    "geo.region": "IN-TN",
    "geo.placename": "Bodinayakanur",
    "geo.position": "10.0104;77.3498",
    ICBM: "10.0104, 77.3498",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#10241a" },
    { media: "(prefers-color-scheme: light)", color: "#10241a" },
  ],
  colorScheme: "dark",
  viewportFit: "cover",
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
