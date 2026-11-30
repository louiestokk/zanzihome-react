import { getPartnerListings } from "../../../lib/partnerListings";

export const revalidate = 900;

export async function GET() {
  try {
    const properties = await getPartnerListings();
    return Response.json(properties);
  } catch (error) {
    console.error("Error fetching partner listings:", error);
    return Response.json(
      { error: "Could not load partner listings." },
      { status: 502 }
    );
  }
}
