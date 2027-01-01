function parseFirestoreDocument(doc) {
  const fields = doc.fields || {};
  const result = { id: doc.name.split("/").pop() };
  
  for (const [key, value] of Object.entries(fields)) {
    if ("stringValue" in value) {
      result[key] = value.stringValue;
    } else if ("booleanValue" in value) {
      result[key] = value.booleanValue;
    } else if ("integerValue" in value) {
      result[key] = Number(value.integerValue);
    } else if ("doubleValue" in value) {
      result[key] = Number(value.doubleValue);
    } else if ("arrayValue" in value) {
      const values = value.arrayValue.values || [];
      result[key] = values.map(v => {
        if ("stringValue" in v) return v.stringValue;
        if ("integerValue" in v) return Number(v.integerValue);
        if ("doubleValue" in v) return Number(v.doubleValue);
        if ("booleanValue" in v) return v.booleanValue;
        return v;
      });
    } else if ("nullValue" in value) {
      result[key] = null;
    } else {
      result[key] = value;
    }
  }
  return result;
}

function mapPartnerListingToAd(partnerListing) {
  const price = String(partnerListing.price || "")
    .replace(/[^0-9.]/g, "")
    .replace(/\.(?=.*\.)/g, "");
  const size = String(partnerListing.size || "").replace(/,/g, "");

  return {
    adId: `mayer-${partnerListing.id}`,
    partnerSlug: partnerListing.id,
    partnerAgency: "Partner Agency",
    Name: "Partner Agency",
    Email: "joe@mayer.co.tz",
    Title: partnerListing.title,
    Text: partnerListing.description,
    Price: price || "",
    Size: size,
    Rooms: partnerListing.rooms || 0,
    Bath: partnerListing.bathrooms || 0,
    Baths: partnerListing.bathrooms || 0,
    isCompany: true,
    isPartnerAgency: true,
    About: "A premium real estate agency in Zanzibar specializing in luxury beachfront villas, plots, and apartments.",
    Area: partnerListing.Area,
    category: partnerListing.category,
    Rent: partnerListing.Rent,
    Sell: partnerListing.Rent !== "Rent",
    adType: "RealEstate",
    paid: true,
    removed: false,
    featured: false,
    startDate: "2026-12-31",
    url: partnerListing.imagesArray || [partnerListing.url],
    uri: partnerListing.url,
    imagesArray: partnerListing.imagesArray || [partnerListing.url],
    externalUrl: partnerListing.externalUrl,
  };
}

export async function getProperties() {
  let firestoreProperties = [];
  try {
    const url = "https://firestore.googleapis.com/v1/projects/homenet-47307/databases/(default)/documents/newAd?pageSize=300";
    const res = await fetch(url, { next: { revalidate: 30 } }); // Cache for 30 seconds
    if (!res.ok) throw new Error("Firestore REST API response error");
    const data = await res.json();
    firestoreProperties = (data.documents || []).map(parseFirestoreDocument);
  } catch (error) {
    console.error("Error loading Firestore properties:", error);
  }

  const { getHiddenPartnerSlugs, getPartnerListings } = await import("./partnerListings");
  let partnerProperties = [];
  try {
    partnerProperties = await getPartnerListings();
  } catch (partnerError) {
    console.error("Could not merge Partner Agency listings:", partnerError);
  }

  firestoreProperties = firestoreProperties.filter(
    (property) => !(property.partnerSlug && property.removed === true)
  );

  const hiddenPartnerSlugs = await getHiddenPartnerSlugs();
  const partnerAds = partnerProperties
    .filter((property) => !hiddenPartnerSlugs.has(property.id))
    .map(mapPartnerListingToAd);
  const existingPartnerSlugs = new Set(
    firestoreProperties
      .filter((property) => property.partnerSlug)
      .map((property) => property.partnerSlug)
  );
  const newPartnerAds = partnerAds.filter(
    (property) => !existingPartnerSlugs.has(property.partnerSlug)
  );

  return [...newPartnerAds, ...firestoreProperties];
}
