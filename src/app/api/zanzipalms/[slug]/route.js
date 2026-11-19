import { getZanzipalmsProperty } from "../../../../lib/zanzipalms";

export const revalidate = 900;

export async function GET(_request, { params }) {
  try {
    const property = await getZanzipalmsProperty(params.slug);
    if (!property) {
      return Response.json({ error: "Zanzipalms property not found." }, { status: 404 });
    }

    return Response.json(property);
  } catch (error) {
    console.error(`Error fetching Zanzipalms property "${params.slug}":`, error);
    return Response.json(
      { error: "Could not load the Zanzipalms property." },
      { status: 502 }
    );
  }
}
