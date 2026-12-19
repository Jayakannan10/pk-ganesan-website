import type { Metadata, Viewport } from "next";
import { Fraunces, Noto_Serif_Tamil, Noto_Sans_Tamil, Manrope, IBM_Plex_Mono } from "next/font/google";
import { InlineScript } from "@/components/InlineScript";
import { langBootScript } from "@/lib/lang";
import "./globals.css";

const serifEn = Fraunces({ subsets: ["latin"], axes: ["opsz", "SOFT"], style: ["normal", "italic"], variable: "--font-serif-en" });
const serifTa = Noto_Serif_Tamil({ subsets: ["tamil"], variable: "--font-serif-ta" });
const sansTa = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-sans-ta" });
const sans = Manrope({ subsets: ["latin"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono" });

const siteUrl = "https://pkganesandocumentation.com";
const title = {
  default: "P.K Ganesan Documentation | Licensed Deed Writers, Bodinayakanur",
  template: "%s | P.K Ganesan Documentation",
};
const description =
  "Government-licensed property document writers in Bodinayakanur, Tamil Nadu. Third generation, 60 years. Sale deeds, agreements, gift & settlement, partition, mortgage, lease, power of attorney, wills, patta transfer and EC. அரசு உரிமம் பெற்ற பத்திர எழுத்தர்கள், போடிநாயக்கனூர்.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: "P.K Ganesan Documentation",
  authors: [{ name: "P.K Ganesan Documentation" }],
  creator: "P.K Ganesan Documentation",
  publisher: "P.K Ganesan Documentation",
  keywords: [
    "P.K Ganesan Documentation",
    "deed writer Bodinayakanur",
    "document writer Theni",
    "sale deed Tamil Nadu",
    "கிரைய பத்திரம்",
    "பத்திர எழுத்தர்",
    "போடிநாயக்கனூர்",
    "patta transfer",
    "encumbrance certificate",
    "power of attorney",
    "partition deed",
    "gift settlement deed",
    "rental agreement Bodinayakanur",
    "licensed document writer",
  ],
  alternates: {
    canonical: "/",
    languages: { "ta-IN": "/", "en-IN": "/" },
  },
  openGraph: {
    type: "website",
    locale: "ta_IN",
    alternateLocale: ["en_IN"],
    url: siteUrl,
    siteName: "P.K Ganesan Documentation",
    title: title.default,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: title.default,
    description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  category: "legal services",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#10241a" },
    { media: "(prefers-color-scheme: light)", color: "#10241a" },
  ],
  colorScheme: "dark",
  // draw under the notch / home bar; the CSS keeps content clear with env(safe-area-inset-*)
  viewportFit: "cover",
};

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "LegalService",
    "@id": `${siteUrl}/#business`,
    name: "P.K Ganesan Documentation",
    alternateName: ["P.K. கணேசன் டாக்குமென்டேஷன்", "PKG Documentation"],
    description,
    url: siteUrl,
    image: `${siteUrl}/images/pk-ganesan.png`,
    telephone: ["+91-97916-18600", "+91-92452-88713", "+91-97870-52717"],
    priceRange: "₹₹",
    currenciesAccepted: "INR",
    paymentAccepted: "Cash",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Old Meenakshi Theatre Complex",
      addressLocality: "Bodinayakanur",
      addressRegion: "Tamil Nadu",
      postalCode: "625513",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 10.0104,
      longitude: 77.3498,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "09:30",
        closes: "20:00",
      },
    ],
    areaServed: [
      { "@type": "City", name: "Bodinayakanur" },
      { "@type": "AdministrativeArea", name: "Theni District" },
      { "@type": "State", name: "Tamil Nadu" },
    ],
    knowsLanguage: ["ta", "en"],
    founder: { "@type": "Person", name: "P.K Ganesan" },
    employee: [
      { "@type": "Person", name: "P.K Ganesan", jobTitle: "Licensed deed writer" },
      { "@type": "Person", name: "S. Venkadesan", jobTitle: "Assistant" },
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Property documents",
      itemListElement: [
        "Sale deed",
        "Agreement of sale",
        "Gift / settlement deed",
        "Partition deed",
        "Mortgage deed",
        "Rental and lease agreement",
        "Power of attorney",
        "Will",
        "Patta transfer and EC",
      ].map((name) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name },
      })),
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    name: "P.K Ganesan Documentation",
    inLanguage: ["ta-IN", "en-IN"],
    publisher: { "@id": `${siteUrl}/#business` },
  },
];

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
