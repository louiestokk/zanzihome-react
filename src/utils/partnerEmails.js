/**
 * List of verified partner company email addresses.
 * Only listings created by or associated with these email addresses
 * will receive the "✓ Partner" badge on the platform.
 */
export const partnerEmails = [
  "dana@coccolagoon.com"
  // Add other partner emails here
];

export const PARTNER_AGENCY_NAME = "ZanziHome Partner Agency";

const PARTNER_AGENCY_EMAIL_DOMAIN = "zanzipalms.com";
const PARTNER_AGENCY_SOURCE_NAME = PARTNER_AGENCY_EMAIL_DOMAIN.split(".")[0];

export function isPartnerAgencyContact(companyName, companyEmail) {
  const normalizedName =
    typeof companyName === "string" ? companyName.trim().toLowerCase() : "";
  const normalizedEmail =
    typeof companyEmail === "string" ? companyEmail.trim().toLowerCase() : "";

  return (
    normalizedName === PARTNER_AGENCY_NAME.toLowerCase() ||
    normalizedName.startsWith(PARTNER_AGENCY_SOURCE_NAME) ||
    normalizedEmail.endsWith(`@${PARTNER_AGENCY_EMAIL_DOMAIN}`)
  );
}

/**
 * Helper function to check if an advertisement belongs to a partner company.
 * Matches against the listing's contact Email or the user's creator Email (userEmail).
 * 
 * @param {Object} ad - The advertisement object from Firestore
 * @returns {boolean} - True if the ad is from a verified partner
 */
export function isPartnerAd(ad) {
  if (!ad) return false;
  
  const email = (ad.Email || ad.email || ad.userEmail || "").toLowerCase().trim();
  
  return isPartnerAgencyContact(ad.Name, email) || partnerEmails.some(
    (partnerEmail) => partnerEmail.toLowerCase().trim() === email
  );
}
