const PARTNER_LISTINGS_BASE_URL = "https://zanzipalms.com";
const PARTNER_SOURCE_NAME = new URL(PARTNER_LISTINGS_BASE_URL).hostname.split(".")[0];
const FALLBACK_IMAGE = "https://images.pexels.com/photos/14667295/pexels-photo-14667295.jpeg";

function decodeXml(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function getListingData(html) {
  const scripts = html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );

  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script[1]);
      const items = Array.isArray(parsed) ? parsed : parsed["@graph"] || [parsed];
      const listing = items.find((item) => {
        const types = Array.isArray(item["@type"]) ? item["@type"] : [item["@type"]];
        return types.includes("RealEstateListing");
      });

      if (listing) return listing;
    } catch (error) {
      console.error("Could not parse partner listing data:", error);
    }
  }

  return null;
}

function getTextContent(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function getDescription(html, fallback) {
  const section = html.match(/<section\b[^>]*aria-labelledby=["']desc-h["'][^>]*>([\s\S]*?)<\/section>/i)?.[1];
  return section ? getTextContent(section) : fallback || "";
}

function sanitizeDescription(description) {
  const sourceNamePattern = new RegExp(
    `\\b${PARTNER_SOURCE_NAME}(?:\\s+real\\s+estate\\s+company)?\\b`,
    "gi"
  );
  const contactSentencePattern =
    /\b(?:contact|call|phone|telephone|email|e-mail|whatsapp|reach|text|agent|broker|listed by|seller|owner)\b/i;

  return String(description || "")
    .split(/(?<=[.!?])\s+|\n+/)
    .filter((sentence) => !contactSentencePattern.test(sentence))
    .map((sentence) =>
      sentence
        .replace(/(?:https?:\/\/|www\.)[^\s<>"']+/gi, " ")
        .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, " ")
        .replace(sourceNamePattern, " ")
        .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, " ")
        .replace(/\s+([,.;!?])/g, "$1")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter(Boolean)
    .join(" ");
}

function formatPrice(offer, pageText, isRent) {
  const textPrice = pageText.match(/USD\s*([\d,]+(?:\.\d+)?)(?:\s+per\s+(month|week|night|day|year))?/i);
  const amount = Number(offer?.price);
  const suffix = isRent && textPrice?.[2] ? ` per ${textPrice[2].toLowerCase()}` : "";

  if (Number.isFinite(amount) && amount > 0) {
    const formattedAmount = new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(amount);
    return `$${formattedAmount}${suffix}`;
  }

  if (textPrice) {
    const unit = textPrice[2] ? ` per ${textPrice[2].toLowerCase()}` : "";
    return `$${textPrice[1]}${unit}`;
  }

  return "Price on Request";
}

function getCategory(propertyType, title) {
  const type = `${propertyType || ""} ${title || ""}`.toLowerCase();

  if (/\b(land|plot|beachfront|farmland)\b/.test(type)) return "Land";
  if (/\b(hotel|business|commercial)\b/.test(type)) return "Business";
  if (/\b(apartment|condo|condominium)\b/.test(type)) return "Apartment";

  return "House";
}

function mapListing(listing, sitemapImages, html, slug) {
  const about = Array.isArray(listing.about) ? listing.about[0] : listing.about || {};
  const offer = Array.isArray(listing.offers) ? listing.offers[0] : listing.offers || {};
  const propertyUrl = listing.url || `${PARTNER_LISTINGS_BASE_URL}/properties/${slug}/`;
  const pageText = getTextContent(html);
  const location = about.address?.addressLocality || "Zanzibar";
  const isRent = /lease|rent/i.test(offer.businessFunction || "") || /\bfor rent\b/i.test(pageText);
  const images = [...new Set([listing.image, ...sitemapImages].filter(Boolean))];
  const image = images[0] || FALLBACK_IMAGE;
  const sizeMatch = pageText.match(/(?:land|floor)\s+area\s+([\d,.]+)\s*m(?:²|2)(?![a-z])/i);
  const bedrooms = Number(about.numberOfBedrooms) || Number(pageText.match(/(\d+)\s+bedrooms?\b/i)?.[1]) || 0;
  const bathrooms = Number(about.numberOfBathroomsTotal) || Number(pageText.match(/(\d+)\s+bathrooms?\b/i)?.[1]) || 0;

  return {
    id: slug,
    title: listing.name || slug.replace(/-/g, " "),
    url: image,
    imagesArray: images.length > 0 ? images : [FALLBACK_IMAGE],
    category: getCategory(about["@type"], listing.name),
    Area: location,
    Rent: isRent ? "Rent" : "Sale",
    price: formatPrice(offer, pageText, isRent),
    size: sizeMatch?.[1] || "",
    rooms: bedrooms,
    bathrooms,
    description: sanitizeDescription(getDescription(html, listing.description)),
    externalUrl: propertyUrl,
  };
}

async function fetchPropertyPage(url, images, slug) {
  const response = await fetch(url, { next: { revalidate: 900 } });
  if (!response.ok) {
    throw new Error(`Partner listing source returned HTTP ${response.status} for ${url}`);
  }

  const html = await response.text();
  const listing = getListingData(html);
  return listing ? mapListing(listing, images, html, slug) : null;
}

function readSitemapEntries(sitemap) {
  return [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/gi)]
    .map((match) => {
      const loc = match[1].match(/<loc>([\s\S]*?)<\/loc>/i)?.[1];
      if (!loc) return null;

      const url = new URL(decodeXml(loc.trim()), PARTNER_LISTINGS_BASE_URL);
      if (url.origin !== PARTNER_LISTINGS_BASE_URL || !url.pathname.startsWith("/properties/")) {
        return null;
      }

      const slug = url.pathname.split("/").filter(Boolean).pop();
      if (!slug) return null;

      const images = [...match[1].matchAll(/<image:loc>([\s\S]*?)<\/image:loc>/gi)]
        .map((image) => decodeXml(image[1].trim()));

      return { slug, url: url.toString(), images };
    })
    .filter(Boolean);
}

async function mapWithConcurrency(items, concurrency, callback) {
  const results = new Array(items.length);
  let nextIndex = 0;

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (nextIndex < items.length) {
        const index = nextIndex++;
        results[index] = await callback(items[index]);
      }
    })
  );

  return results;
}

export async function getPartnerListings() {
  const response = await fetch(`${PARTNER_LISTINGS_BASE_URL}/sitemap-properties.xml`, {
    next: { revalidate: 900 },
  });
  if (!response.ok) {
    throw new Error(`Could not load partner property sitemap: HTTP ${response.status}`);
  }

  const entries = readSitemapEntries(await response.text());
  if (entries.length === 0) {
    throw new Error("The partner property sitemap did not contain any property URLs.");
  }

  const properties = await mapWithConcurrency(entries, 6, async (entry) => {
    try {
      return await fetchPropertyPage(entry.url, entry.images, entry.slug);
    } catch (error) {
      console.error(`Could not load partner property "${entry.slug}":`, error);
      return null;
    }
  });
  const availableProperties = properties.filter(Boolean);

  if (availableProperties.length === 0) {
    throw new Error("Could not load any properties from the partner property sitemap.");
  }

  return availableProperties;
}

export async function getPartnerListing(slug) {
  if (!/^[a-z0-9-]+$/i.test(slug)) return null;

  const sitemapResponse = await fetch(`${PARTNER_LISTINGS_BASE_URL}/sitemap-properties.xml`, {
    next: { revalidate: 900 },
  });
  if (!sitemapResponse.ok) {
    throw new Error(`Could not load partner property sitemap: HTTP ${sitemapResponse.status}`);
  }

  const sitemapEntry = readSitemapEntries(await sitemapResponse.text())
    .find((entry) => entry.slug === slug);
  const url = sitemapEntry?.url || `${PARTNER_LISTINGS_BASE_URL}/properties/${slug}/`;
  const response = await fetch(url, { next: { revalidate: 900 } });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Partner listing source returned HTTP ${response.status} for ${url}`);
  }
  const html = await response.text();
  const listing = getListingData(html);
  return listing ? mapListing(listing, sitemapEntry?.images || [], html, slug) : null;
}
