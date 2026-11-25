import { connection } from "next/server";
import { services, site } from "@/config/site";
import { getSettings } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/seo";
import { JsonLd } from "./json-ld";

/**
 * Tells Google who the business is (name, logo, phone, address) and that the site has a product search.
 * Shown on the home page; the logo here is what Google can use in search results and the knowledge panel.
 */
export async function SiteJsonLd() {
  await connection();
  const s = await getSettings();
  const email = s.contactEmail || site.email;
  const org = absoluteUrl("/#organization");

  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": ["Organization", "HomeAndConstructionBusiness"],
            "@id": org,
            name: site.name,
            alternateName: site.shortName,
            url: absoluteUrl("/"),
            logo: { "@type": "ImageObject", url: absoluteUrl("/logo.png"), width: 512, height: 512 },
            image: absoluteUrl("/og-image.jpg"),
            description: site.seoDescription,
            telephone: "+8801345962009",
            ...(email ? { email } : {}),
            address: { "@type": "PostalAddress", streetAddress: s.officeAddress || site.address, addressCountry: "BD" },
            areaServed: { "@type": "Country", name: "Bangladesh" },
            contactPoint: {
              "@type": "ContactPoint",
              telephone: "+8801345962009",
              contactType: "customer service",
              areaServed: "BD",
              availableLanguage: ["bn", "en"],
            },
            knowsAbout: services.map((x) => x.title),
            ...(s.socials.length ? { sameAs: s.socials.map((x) => x.url) } : {}),
          },
          {
            "@type": "WebSite",
            "@id": absoluteUrl("/#website"),
            name: site.name,
            alternateName: site.shortName,
            url: absoluteUrl("/"),
            inLanguage: "bn-BD",
            publisher: { "@id": org },
            potentialAction: {
              "@type": "SearchAction",
              target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl("/products")}?q={search_term_string}` },
              "query-input": "required name=search_term_string",
            },
          },
        ],
      }}
    />
  );
}
