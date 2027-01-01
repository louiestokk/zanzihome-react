import React from "react";
import PartnerAgencyPage from "../../../views/PartnerAgencyPage";

export const metadata = {
  title: "Partner Agency | ZanziHome",
  description: "Discover premium properties, beachfront villas, plots and luxury condos in Paje, Jambiani and across Zanzibar from our Partner Agency.",
  alternates: {
    canonical: "https://www.zanzihome.com/partners/zanzihome-partner-agency",
  },
};

export default function PartnerAgencyPageRoute() {
  return <PartnerAgencyPage />;
}
