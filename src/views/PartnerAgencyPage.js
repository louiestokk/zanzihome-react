"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { BiMap } from "react-icons/bi";
import Abovefooter from "../components/Abovefooter";
import AdBanner from "../components/AdBanner";
import MatchRequestStepper from "../components/MatchRequestStepper";

const PartnerAgencyPage = () => {
  const router = useRouter();
  const [properties, setProperties] = useState([]);
  const [filteredProperties, setFilteredProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Filter states
  const [offerType, setOfferType] = useState("All"); // All, Sale, Rent
  const [propertyType, setPropertyType] = useState("All"); // All, House, Apartment, Land, Business
  const [selectedArea, setSelectedArea] = useState("Whole Zanzibar");
  const [dynamicAreas, setDynamicAreas] = useState([]);

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const response = await fetch("/api/partner-listings");
        if (!response.ok) throw new Error("API request failed");
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid partner listings response");
        setProperties(data);
        setFilteredProperties(data);

        // Generate dynamic area options
        const areas = Array.from(new Set(data.map(p => p.Area))).filter(Boolean).sort();
        setDynamicAreas(areas);
      } catch (err) {
        console.error("Error fetching partner agency listings:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchProperties();
  }, []);

  // Filter logic
  useEffect(() => {
    let result = [...properties];

    if (offerType !== "All") {
      result = result.filter(p => p.Rent === offerType);
    }

    if (propertyType !== "All") {
      result = result.filter(p => p.category === propertyType);
    }

    if (selectedArea !== "Whole Zanzibar") {
      result = result.filter(p => p.Area === selectedArea);
    }

    setFilteredProperties(result);
  }, [offerType, propertyType, selectedArea, properties]);

  return (
    <section style={{ fontFamily: "Poppins, sans-serif", background: "#fafbfa", paddingBottom: "40px" }}>
      

      

      {/* Hero Header */}
      <section className="partner-page-hero">
        <div className="partner-breadcrumbs">
          <Link href="/">Home</Link>
          <span>/</span>
          <span>Partner Agency</span>
        </div>
        <h1 className="partner-page-hero-title">Partner Agency Listings</h1>
        <p className="partner-page-hero-subtitle">
          Explore our Partner Agency collection of premium villas, apartments, beachfront plots, and commercial projects across Zanzibar.
        </p>
      </section>

      {/* Filter Dashboard */}
      <div className="partner-filter-wrapper">
        <div className="partner-filter-row">
          
          {/* Offer Type */}
          <div>
            <div className="filter-group-label">Offer Type</div>
            <div className="segmented-group">
              <button
                className={`segmented-btn ${offerType === "All" ? "active" : ""}`}
                onClick={() => setOfferType("All")}
              >
                All
              </button>
              <button
                className={`segmented-btn ${offerType === "Sale" ? "active" : ""}`}
                onClick={() => setOfferType("Sale")}
              >
                For Sale
              </button>
              <button
                className={`segmented-btn ${offerType === "Rent" ? "active" : ""}`}
                onClick={() => setOfferType("Rent")}
              >
                For Rent
              </button>
            </div>
          </div>

          {/* Property Category */}
          <div>
            <div className="filter-group-label">Property Type</div>
            <div className="tags-group">
              {["All", "House", "Apartment", "Land", "Business"].map((type) => (
                <button
                  key={type}
                  className={`tag-btn ${propertyType === type ? "active" : ""}`}
                  onClick={() => setPropertyType(type)}
                >
                  {type === "All" ? "All Types" : type}
                </button>
              ))}
            </div>
          </div>

          {/* Location Dropdown */}
          <div className="select-group-container">
            <div className="filter-group-label">Location</div>
            <div className="select-wrapper">
              <BiMap className="select-icon" />
              <select
                className="select-field"
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
              >
                <option value="Whole Zanzibar">Whole Zanzibar</option>
                {dynamicAreas.map((area, idx) => (
                  <option key={idx} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

        </div>
      </div>

      {/* Main Grid
      <div className="grid-container">
        {loading ? (
          <div className="cards-grid">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="skeleton-card">
                <div className="skeleton-img" />
                <div className="skeleton-body">
                  <div className="skeleton-bar" style={{ width: "40%" }} />
                  <div className="skeleton-bar" style={{ width: "90%" }} />
                  <div className="skeleton-bar" style={{ width: "60%" }} />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#b91c1c" }}>
            Failed to load partner agency properties. Please try again later.
          </div>
        ) : filteredProperties.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
            No properties found matching your filters.
          </div>
        ) : (
          <div className="cards-grid">
            {filteredProperties.map((prop) => (
              <div
                key={prop.id}
                className="prop-card"
                onClick={() => router.push(`/partners/zanzihome-partner-agency/property/${prop.id}`)}
              >
                Image
                <div className="prop-img-wrapper">
                  <img
                    loading="lazy"
                    src={prop.url}
                    alt={prop.title}
                    className="prop-img"
                  />
                  <div className="prop-badge-partner">Partner Agency</div>
                  <div className="prop-badge-transaction">
                    {prop.Rent === "Rent" ? "For Rent" : "For Sale"}
                  </div>
                </div>

                Card Body
                <div className="prop-card-body">
                  <div>
                    <div className="prop-card-header">
                      <span className="prop-category-tag">{prop.category}</span>
                    </div>
                    <h3 className="prop-title">{prop.title}</h3>
                  </div>

                  <div>
                    <div className="prop-price-row">
                      <span className="prop-price">{prop.price}</span>
                    </div>
                    
                    <div className="prop-specs">
                      <div className="prop-spec-item">
                        <BiMap style={{ color: "#013a17", fontSize: "16px" }} />
                        <span>{prop.Area}</span>
                      </div>
                      {prop.size && (
                        <div className="prop-spec-item" style={{ marginLeft: "auto" }}>
                          <span>{prop.size} m²</span>
                        </div>
                      )}
                      {prop.rooms > 0 && (
                        <div className="prop-spec-item">
                          <span>{prop.rooms} {prop.rooms > 1 ? "Beds" : "Bed"}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      */}

      <div className="grid-container" id="properties">
        {loading ? (
          <div className="cards-grid">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="skeleton-card">
                <div className="skeleton-img" />
                <div className="skeleton-body">
                  <div className="skeleton-bar" style={{ width: "40%" }} />
                  <div className="skeleton-bar" style={{ width: "90%" }} />
                  <div className="skeleton-bar" style={{ width: "60%" }} />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#b91c1c" }}>
            Failed to load Partner Agency properties. Please try again later.
          </div>
        ) : filteredProperties.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
            No properties found matching your filters.
          </div>
        ) : (
          <div className="cards-grid">
            {filteredProperties.map((prop) => (
              <Link
                key={prop.id}
                href={`/partners/zanzihome-partner-agency/property/${prop.id}`}
                className="prop-card"
              >
                <div className="prop-img-wrapper">
                  <img loading="lazy" src={prop.url} alt={prop.title} className="prop-img" />
                  <div className="prop-badge-partner">Partner Agency</div>
                  <div className="prop-badge-transaction">
                    {prop.Rent === "Rent" ? "For Rent" : "For Sale"}
                  </div>
                </div>
                <div className="prop-card-body">
                  <div className="prop-card-header">
                    <span className="prop-category-tag">{prop.category}</span>
                  </div>
                  <h3 className="prop-title">{prop.title}</h3>
                  <div className="prop-price-row">
                    <span className="prop-price">{prop.price}</span>
                  </div>
                  <div className="prop-specs">
                    <div className="prop-spec-item">
                      <BiMap style={{ color: "#013a17", fontSize: "16px" }} />
                      <span>{prop.Area}</span>
                    </div>
                    {prop.size && <div className="prop-spec-item" style={{ marginLeft: "auto" }}><span>{prop.size} m²</span></div>}
                    {prop.rooms > 0 && <div className="prop-spec-item"><span>{prop.rooms} Beds</span></div>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div style={{ maxWidth: "1200px", margin: "2rem auto" }}>
        <MatchRequestStepper />
      </div>

      <Abovefooter />
    </section>
  );
};

export default PartnerAgencyPage;
