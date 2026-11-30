import { getPartnerListing } from "../../../../lib/partnerListings";

export const revalidate = 900;

export async function GET(_request, { params }) {
  try {
    const property = await getPartnerListing(params.slug);
    if (!property) {
      return Response.json({ error: "Partner property not found." }, { status: 404 });
    }

    return Response.json(property);
  } catch (error) {
    console.error(`Error fetching partner property "${params.slug}":`, error);
    return Response.json(
      { error: "Could not load the partner property." },
      { status: 502 }
    );
  }
}
