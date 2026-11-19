import { getZanzipalmsProperties } from "../../../lib/zanzipalms";

export const revalidate = 900;

export async function GET() {
  try {
    const properties = await getZanzipalmsProperties();
    return Response.json(properties);
  } catch (error) {
    console.error("Error fetching Zanzipalms partner listings:", error);
    return Response.json(
      { error: "Could not load Zanzipalms partner listings." },
      { status: 502 }
    );
  }
}
