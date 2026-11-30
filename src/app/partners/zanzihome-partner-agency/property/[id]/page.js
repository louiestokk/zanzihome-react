import React from "react";
import PartnerAgencyDetailsPage from "../../../../../views/PartnerAgencyDetailsPage";
import { getPartnerListing } from "../../../../../lib/partnerListings";

const siteUrl = "https://www.zanzihome.com";

function getSchemaType(category) {
  if (category === "Land") return "Landform";
  if (category === "Apartment") return "Apartment";
  if (category === "Business") return "CommercialProperty";
  return "House";
}

export async function generateMetadata({ params }) {
  const property = await getPartnerListing(params.id);

  if (!property) {
    return {
      title: "Partner Agency Property | ZanziHome",
      description: "Explore luxury partner properties in Zanzibar.",
    };
  }

  const canonical = `${siteUrl}/partners/zanzihome-partner-agency/property/${property.id}`;
  const title = `${property.title} in ${property.Area}, Zanzibar | ZanziHome`;
  const description = property.description || `Explore ${property.title} in ${property.Area}, Zanzibar.`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      url: canonical,
      title,
      description,
      images: [{ url: property.url }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [property.url],
    },
  };
}

export default async function PartnerAgencyDetailsPageRoute({ params }) {
  const property = await getPartnerListing(params.id);

  if (!property) return <PartnerAgencyDetailsPage />;

  const canonical = `${siteUrl}/partners/zanzihome-partner-agency/property/${property.id}`;
  const price = property.price.match(/[\d,.]+/)?.[0]?.replace(/,/g, "");
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: `${property.title} in ${property.Area}, Zanzibar`,
        description: property.description,
        mainEntity: { "@id": `${canonical}#property` },
      },
      {
        "@type": getSchemaType(property.category),
        "@id": `${canonical}#property`,
        name: property.title,
        description: property.description,
        url: canonical,
        image: property.url,
        address: {
          "@type": "PostalAddress",
          addressLocality: property.Area,
          addressRegion: "Zanzibar",
          addressCountry: "TZ",
        },
        ...(property.rooms ? { numberOfRooms: property.rooms } : {}),
        ...(property.size
          ? {
              floorSize: {
                "@type": "QuantitativeValue",
                value: property.size.replace(/,/g, ""),
                unitCode: "MTK",
              },
            }
          : {}),
        offers: {
          "@type": "Offer",
          url: canonical,
          priceCurrency: "USD",
          availability: "https://schema.org/InStock",
          seller: { "@type": "RealEstateAgent", name: "ZanziHome Partner Agency" },
          ...(price ? { price } : {}),
        },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <PartnerAgencyDetailsPage />
    </>
  );
}
