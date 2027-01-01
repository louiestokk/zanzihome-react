import { getHiddenPartnerSlugs, getPartnerListings } from "../../../lib/partnerListings";

export const revalidate = 30;

export async function GET() {
  try {
    const properties = await getPartnerListings();
    const hiddenSlugs = await getHiddenPartnerSlugs();
    return Response.json(properties.filter((property) => !hiddenSlugs.has(property.id)));
  } catch (error) {
    console.error("Error fetching partner listings:", error);
    return Response.json(
      { error: "Could not load partner listings." },
      { status: 502 }
    );
  }
}
