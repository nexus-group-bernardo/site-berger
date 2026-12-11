import type { Metadata, Viewport } from "next";
import { Saira, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { site, services, fullAddress } from "@/config/site";

const saira = Saira({
  variable: "--font-saira",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono-face",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const description =
  "Martelinho de ouro, reparo de arranhões, espelhamento, lavagem e higienização interna no Sarandi, Zona Norte de Porto Alegre. Atendemos serviços de seguradoras. " +
  site.slogan;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Berger Estética Automotiva | Martelinho de ouro e polimento em Porto Alegre",
    template: "%s | Berger Estética Automotiva",
  },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: site.name,
    title: "Berger Estética Automotiva",
    description,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#07080a",
  colorScheme: "dark",
};

function jsonLd() {
  const a = site.address;
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "AutoBodyShop",
    "@id": `${site.url}/#oficina`,
    name: site.name,
    slogan: site.slogan,
    description,
    url: site.url,
    telephone: site.phone.e164,
    address: {
      "@type": "PostalAddress",
      streetAddress: a.street,
      addressLocality: a.city,
      addressRegion: a.state,
      addressCountry: a.country,
      ...(a.postalCode ? { postalCode: a.postalCode } : {}),
    },
    areaServed: [
      { "@type": "Place", name: `${a.district}, ${a.city}` },
      { "@type": "Place", name: `${a.region} de ${a.city}` },
    ],
    sameAs: [site.instagram.url],
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress())}`,
    contactPoint: [
      { "@type": "ContactPoint", telephone: site.phone.e164, contactType: "customer service", availableLanguage: "Portuguese" },
      {
        "@type": "ContactPoint",
        telephone: `+${site.whatsapp.number}`,
        contactType: "customer service",
        contactOption: "WhatsApp",
        availableLanguage: "Portuguese",
      },
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Serviços",
      itemListElement: services.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.name, description: s.body },
      })),
    },
  };
  if (a.geo) data.geo = { "@type": "GeoCoordinates", latitude: a.geo.lat, longitude: a.geo.lng };
  if (site.logo) data.logo = `${site.url}${site.logo}`;
  if (site.hours.length)
    data.openingHoursSpecification = site.hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.days,
      opens: h.opens,
      closes: h.closes,
    }));
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${saira.variable} ${mono.variable} antialiased`}>
      <body className="min-h-dvh bg-ink text-chalk">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd() }} />
        {children}
      </body>
    </html>
  );
}
