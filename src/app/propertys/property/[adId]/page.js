import React from "react";
import { notFound, redirect } from "next/navigation";
import SingelFirebaseObject from "../../../../components/SingelFirebaseObject";
import { db } from "../../../../firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { getPartnerListing } from "../../../../lib/partnerListings";

async function getAdDetails(adId) {
  if (String(adId).startsWith("mayer-")) {
    return getPartnerListing(String(adId).replace(/^mayer-/, ""));
  }

  try {
    const adsRef = collection(db, "newAd");
    
    // Check both Number and String representations to be safe
    let q = query(adsRef, where("adId", "==", Number(adId)));
    let querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      q = query(adsRef, where("adId", "==", String(adId)));
      querySnapshot = await getDocs(q);
    }
    
    if (!querySnapshot.empty) {
      return querySnapshot.docs[0].data();
    }
  } catch (err) {
    console.error("Error loading ad details for metadata:", err);
  }
  return null;
}

export async function generateMetadata({ params }) {
  const { adId } = params;
  const ad = await getAdDetails(adId);
  
  if (!ad) {
    return {
      title: "Property Details | ZanziHome",
      description: "Explore houses, villas, and apartments for sale or rent in Zanzibar.",
    };
  }

  const propertyTitle = ad.Title || ad.title || "Property";
  const area = ad.Area || "Zanzibar";
  const category = ad.category || "property";
  const rooms = ad.Rooms || ad.rooms || 0;
  const size = ad.Size || ad.size || 0;
  const price = ad.Price || ad.price || "Price on Request";
  const title = `${propertyTitle} in ${area} | Real Estate ${area}`;
  const description = `Looking for ${category.toLowerCase()} in ${area}? Explore ${propertyTitle} with ${rooms} rooms, ${size} m², priced at ${price}. View photos and contact us.`;
  const canonical = `https://www.zanzihome.com/propertys/property/${adId}`;
  const image = ad.uri || ad.url || (ad.imagesArray && ad.imagesArray[0]) || "https://images.pexels.com/photos/14667295/pexels-photo-14667295.jpeg";

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      url: canonical,
      title,
      description,
      type: "website",
      images: [
        {
          url: image,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function SingelFirebaseObjectPageRoute({ params }) {
  const { adId } = params;
  if (String(adId).startsWith("mayer-")) {
    redirect(`/partners/zanzihome-partner-agency/property/${String(adId).replace(/^mayer-/, "")}`);
  }
  const ad = await getAdDetails(adId);
  if (!ad) notFound();
  return <SingelFirebaseObject adId={adId} />;
}
