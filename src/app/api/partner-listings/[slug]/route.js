import { getHiddenPartnerSlugs, getPartnerListing } from "../../../../lib/partnerListings";

export const revalidate = 30;

export async function GET(_request, { params }) {
  try {
    const hiddenSlugs = await getHiddenPartnerSlugs();
    if (hiddenSlugs.has(params.slug)) {
      return Response.json({ error: "Partner property not found." }, { status: 404 });
    }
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
