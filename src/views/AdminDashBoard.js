"use client";

import React, { useState, useEffect } from "react";
import {
  doc,
  collection,
  getDocs,
  updateDoc,
  deleteDoc,
  setDoc
} from "firebase/firestore";
import { db, storage } from "../firebase";
import { ref, getDownloadURL, uploadBytesResumable } from "firebase/storage";
import { setFirestoreData } from "../redux-toolkit/firebaseDataSlice";
import { useDispatch } from "react-redux";
import {
  FiTrash2,
  FiEdit2,
  FiCheck,
  FiX,
  FiUsers,
  FiFileText,
  FiPieChart,
  FiDollarSign,
  FiSearch,
  FiLock,
  FiLogOut,
  FiPhone,
  FiMail,
  FiInbox,
  FiArrowLeft,
  FiCalendar,
  FiLink
} from "react-icons/fi";

const DELETED_PARTNER_LISTINGS_KEY = "deleted_partner_listing_slugs";

const getDeletedPartnerSlugs = () => {
  if (typeof window === "undefined") return new Set();
  try {
    return new Set(JSON.parse(localStorage.getItem(DELETED_PARTNER_LISTINGS_KEY) || "[]"));
  } catch {
    return new Set();
  }
};

const rememberDeletedPartnerSlug = (slug) => {
  if (!slug || typeof window === "undefined") return;
  const deleted = getDeletedPartnerSlugs();
  deleted.add(slug);
  localStorage.setItem(DELETED_PARTNER_LISTINGS_KEY, JSON.stringify([...deleted]));
};

const AdminDashBoard = () => {
  const dispatch = useDispatch();

  // Authentication State
  const [password, setPassword] = useState("");
  // Always start false so server/client first render match; read sessionStorage after mount.
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState("");

  useEffect(() => {
    if (sessionStorage.getItem("admin_authenticated") === "true") {
      setIsAuthenticated(true);
    }
  }, []);

  // Navigation State
  const [activeTab, setActiveTab] = useState("dashboard"); // "dashboard" | "listings" | "customers" | "leads"

  // Data State
  const [firestoreData, setFirestoreDataState] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Leads State
  const [leadsData, setLeadsData] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [selectedLeadsCompany, setSelectedLeadsCompany] = useState(null);
  const [leadsCategory, setLeadsCategory] = useState("listing");

  // Search & Filtering State
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterDealType, setFilterDealType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  // Edit Modal State
  const [editingAd, setEditingAd] = useState(null);
  const [editFormData, setEditFormData] = useState({
    adId: "",
    Title: "",
    price: "",
    Area: "",
    Name: "",
    Email: "",
    Phone: "",
    WhatsApp: "",
    category: "",
    adType: "",
    isCompany: false,
    Rent: false,
    Sell: false,
    paid: false,
    removed: false,
    Text: "",
    uri: "",
    url: []
  });

  // Image Upload State
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploading, setUploading] = useState(false);

  const fetchFirestoreData = async () => {
    setLoading(true);
    try {
      const partnerResponse = await fetch("/api/partner-listings").catch((error) => {
        console.error("Error fetching partner listings:", error);
        return null;
      });

      let partnerAds = [];
      if (partnerResponse?.ok) {
        const partnerListings = await partnerResponse.json();
        if (Array.isArray(partnerListings)) {
          const deletedSlugs = getDeletedPartnerSlugs();
          partnerAds = partnerListings
            .filter((listing) => listing?.id && !deletedSlugs.has(listing.id))
            .map((listing) => ({
              adId: `mayer-${listing.id}`,
              partnerSlug: listing.id,
              partnerAgency: "Partner Agency",
              isPartnerAgency: true,
              Name: "Partner Agency",
              Email: "joe@mayer.co.tz",
              Phone: "",
              WhatsApp: "",
              Title: listing.title,
              Text: listing.description,
              Price: listing.price || "",
              price: listing.price || "",
              Size: listing.size || "",
              Rooms: listing.rooms || 0,
              Bath: listing.bathrooms || 0,
              Baths: listing.bathrooms || 0,
              isCompany: true,
              About: "A premium real estate agency in Zanzibar.",
              Area: listing.Area,
              category: listing.category,
              Rent: listing.Rent,
              Sell: listing.Rent !== "Rent",
              adType: "RealEstate",
              paid: true,
              removed: false,
              externalUrl: listing.externalUrl,
              url: listing.imagesArray || [listing.url],
              uri: listing.url,
              imagesArray: listing.imagesArray || [listing.url]
            }));

        }
      }

      const querySnapshot = await getDocs(collection(db, "newAd"));
      const firestoreData = querySnapshot.docs.map((docSnap) => ({
        ...docSnap.data(),
        id: docSnap.id
      })).filter((ad) => !(ad.partnerSlug && ad.removed === true));

      const removedPartnerSlugs = new Set(
        querySnapshot.docs
          .map((docSnap) => docSnap.data())
          .filter((ad) => ad.partnerSlug && ad.removed === true)
          .map((ad) => ad.partnerSlug)
      );

      await Promise.all(
        partnerAds
          .filter((ad) => !removedPartnerSlugs.has(ad.partnerSlug))
          .map((ad) => {
            const { removed, ...partnerData } = ad;
            return setDoc(
              doc(db, "newAd", `partner-${ad.partnerSlug}`),
              partnerData,
              { merge: true }
            );
          })
      );
      setFirestoreDataState(firestoreData);
      dispatch(setFirestoreData(firestoreData));
      setErrorMessage("");
    } catch (error) {
      console.error("Error fetching admin data:", error);
      setErrorMessage("Could not load data from Firebase. Check credentials.");
    } finally {
      setLoading(false);
    }
  };

  const fetchLeadsData = async () => {
    setLeadsLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, "leads"));
      const newLeads = querySnapshot.docs.map((docSnap) => ({
        ...docSnap.data(),
        id: docSnap.id
      }));
      newLeads.sort((a, b) => {
        const aTime = a.createdAt?.seconds || 0;
        const bTime = b.createdAt?.seconds || 0;
        return bTime - aTime;
      });
      setLeadsData(newLeads);
    } catch (error) {
      console.error("Error fetching leads:", error);
    } finally {
      setLeadsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchFirestoreData();
      fetchLeadsData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  // Auth Handler
  const handleLogin = (e) => {
    e.preventDefault();
    const adminPws = process.env.NEXT_PUBLIC_REACT_APP_ADMIN_DASHBORAD_PWS || "admin123";
    if (password === adminPws) {
      setIsAuthenticated(true);
      sessionStorage.setItem("admin_authenticated", "true");
      setLoginError("");
    } else {
      setLoginError("Invalid password. Please try again.");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("admin_authenticated");
    setPassword("");
  };

  // Toggle paid status quickly
  const handleTogglePaid = async (adDocId, currentPaid) => {
    try {
      const docRef = doc(db, "newAd", adDocId);
      await updateDoc(docRef, { paid: !currentPaid });
      fetchFirestoreData();
    } catch (err) {
      console.error(err);
      alert("Failed to toggle payment status");
    }
  };

  // Toggle removed status quickly
  const handleToggleRemoved = async (adDocId, currentRemoved) => {
    try {
      const docRef = doc(db, "newAd", adDocId);
      await updateDoc(docRef, { removed: !currentRemoved });
      fetchFirestoreData();
    } catch (err) {
      console.error(err);
      alert("Failed to toggle visibility status");
    }
  };

  // Open Edit Modal
  const openEditModal = (ad) => {
    setEditingAd(ad);
    const isRent = ad.Rent === "Rent" || ad.Rent === true;
    setEditFormData({
      adId: ad.adId || "",
      Title: ad.Title || "",
      price: ad.price || ad.Price || "",
      Area: ad.Area || "",
      Name: ad.Name || "",
      Email: ad.Email || "",
      Phone: ad.Phone || "",
      WhatsApp: ad.WhatsApp || "",
      category: ad.category || "",
      adType: ad.adType || "Properties",
      isCompany: ad.isCompany === true || (ad.About && ad.About.trim().length > 0) || false,
      Rent: isRent,
      Sell: !isRent,
      paid: ad.paid === true,
      removed: ad.removed === true,
      Text: ad.Text || ad.desc || "",
      uri: ad.uri || "",
      url: ad.url || []
    });
  };

  const closeEditModal = () => {
    setEditingAd(null);
    setUploadFile(null);
    setUploadPercent(0);
    setUploading(false);
  };

  // Image Upload Handlers
  const handleImageFileChange = (e) => {
    if (e.target.files[0]) {
      setUploadFile(e.target.files[0]);
    }
  };

  const handleImageUpload = (e) => {
    e.preventDefault();
    if (!uploadFile) return;

    setUploading(true);
    const storageRef = ref(storage, `/files/${Date.now()}_${uploadFile.name}`);
    const uploadTask = uploadBytesResumable(storageRef, uploadFile);

    uploadTask.on(
      "state_changed",
      (snapshot) => {
        const pct = Math.round(
          (snapshot.bytesTransferred / snapshot.totalBytes) * 100
        );
        setUploadPercent(pct);
      },
      (err) => {
        console.error("Upload error:", err);
        alert("Upload failed: " + err.message);
        setUploading(false);
      },
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadUrl) => {
          setEditFormData((prev) => {
            let updatedUrlArray = [];
            if (editingAd && prev.url) {
              if (Array.isArray(prev.url)) {
                updatedUrlArray = [...prev.url];
                if (updatedUrlArray.length > 0) {
                  updatedUrlArray[0] = downloadUrl; // replace main image
                } else {
                  updatedUrlArray.push(downloadUrl);
                }
              } else if (typeof prev.url === "string") {
                updatedUrlArray = [downloadUrl, prev.url];
              }
            } else {
              updatedUrlArray = [downloadUrl];
            }

            return {
              ...prev,
              uri: downloadUrl,
              url: updatedUrlArray
            };
          });
          
          setUploading(false);
          setUploadFile(null);
          setUploadPercent(0);
        });
      }
    );
  };

  // Handle Edit Input Change
  const handleEditChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditFormData((prev) => {
      let updated = { ...prev };
      if (type === "checkbox") {
        updated[name] = checked;
        if (name === "Rent" && checked) {
          updated.Sell = false;
        } else if (name === "Sell" && checked) {
          updated.Rent = false;
        }
      } else {
        updated[name] = name === "isCompany" ? (value === "true") : value;
      }
      return updated;
    });
  };

  // Save Edit Updates
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingAd) return;

    try {
      const docRef = doc(db, "newAd", editingAd.id);
      const updatedFields = {
        adId: Number(editFormData.adId),
        Title: editFormData.Title,
        price: editFormData.price,
        Price: editFormData.price, // Keep both price formats synced
        Area: editFormData.Area,
        Name: editFormData.Name,
        Email: editFormData.Email,
        Phone: editFormData.Phone,
        WhatsApp: editFormData.WhatsApp,
        category: editFormData.category,
        adType: editFormData.adType,
        isCompany: editFormData.isCompany,
        Rent: editFormData.Rent ? "Rent" : null,
        Sell: null,
        paid: editFormData.paid,
        removed: editFormData.removed,
        Text: editFormData.Text,
        uri: editFormData.uri,
        url: editFormData.url
      };

      await updateDoc(docRef, updatedFields);
      closeEditModal();
      fetchFirestoreData();
    } catch (err) {
      console.error(err);
      alert("Failed to update listing: " + err.message);
    }
  };

  // Permanent Delete
  const handlePermanentDelete = async (adDocId) => {
    if (
      window.confirm(
        "Are you sure you want to PERMANENTLY delete this listing from Firestore? This action cannot be undone."
      )
    ) {
      try {
        const deletedAd = firestoreData.find((ad) => ad.id === adDocId);
        const partnerSlug = deletedAd?.partnerSlug ||
          (String(deletedAd?.adId || "").startsWith("mayer-")
            ? String(deletedAd.adId).replace(/^mayer-/, "")
            : "");
        if (partnerSlug) {
          rememberDeletedPartnerSlug(partnerSlug);
          const docRef = doc(db, "newAd", adDocId);
          await updateDoc(docRef, { removed: true });
        } else {
          const docRef = doc(db, "newAd", adDocId);
          await deleteDoc(docRef);
        }
        fetchFirestoreData();
      } catch (err) {
        console.error(err);
        alert("Failed to delete listing.");
      }
    }
  };

  // Group Listings by Customer/Email
  const customersMap = {};
  firestoreData.forEach((ad) => {
    const email = ad.Email || "unspecified@zanzihome.com";
    if (!customersMap[email]) {
      customersMap[email] = {
        name: ad.Name || "Unknown Name",
        email: email,
        phone: ad.Phone || "N/A",
        listings: []
      };
    }
    customersMap[email].listings.push(ad);
  });

  const customersList = Object.values(customersMap).sort(
    (a, b) => b.listings.length - a.listings.length
  );

  const matchLeads = leadsData.filter((lead) => lead.leadType === "property_match");
  const listingLeads = leadsData.filter((lead) => lead.leadType !== "property_match");

  // Group listing inquiries by company email
  const leadsCompanyMap = {};
  listingLeads.forEach((lead) => {
    const key = lead.companyEmailKey || (lead.companyEmail || "unspecified@zanzihome.com").trim().toLowerCase();
    if (!leadsCompanyMap[key]) {
      leadsCompanyMap[key] = {
        companyName: lead.companyName || "Unknown Company",
        companyEmail: lead.companyEmail || key,
        leads: []
      };
    }
    leadsCompanyMap[key].leads.push(lead);
  });

  const leadsByCompanyList = Object.values(leadsCompanyMap).sort(
    (a, b) => b.leads.length - a.leads.length
  );

  const totalLeadsCount = leadsData.length;

  const formatLeadDate = (createdAt) => {
    if (!createdAt?.seconds) return "Unknown date";
    return new Date(createdAt.seconds * 1000).toLocaleString();
  };

  const selectedCompanyLeads = selectedLeadsCompany
    ? leadsByCompanyList.find((c) => c.companyEmail.trim().toLowerCase() === selectedLeadsCompany.trim().toLowerCase())
    : null;

  // Stats Calculations
  const totalAdsCount = firestoreData.length;
  const activeAdsCount = firestoreData.filter((el) => !el.removed).length;
  const paidAdsCount = firestoreData.filter((el) => el.paid).length;
  const totalCustomersCount = customersList.length;

  const realEstateAds = firestoreData.filter(
    (el) => !["Vehicle", "Tours", "Taxi"].includes(el.adType)
  );
  const vehicleAds = firestoreData.filter((el) => el.adType === "Vehicle");

  const saleCount = firestoreData.filter((el) => el.Rent !== "Rent" && el.Rent !== true).length;
  const rentCount = firestoreData.filter((el) => el.Rent === "Rent" || el.Rent === true).length;
  const totalDeals = saleCount + rentCount || 1;

  // Category counts (Properties only)
  const houseCount = realEstateAds.filter((el) => el.category === "House").length;
  const apartmentCount = realEstateAds.filter((el) => el.category === "Apartment").length;
  const plotCount = realEstateAds.filter((el) => el.category === "Hand" || el.category === "Land").length;
  const businessCount = realEstateAds.filter((el) => el.category === "Business").length;
  const totalProperties = houseCount + apartmentCount + plotCount + businessCount || 1;

  // Filtered Listings
  const filteredListings = firestoreData.filter((ad) => {
    // Search filter
    const titleMatch = (ad.Title || "").toLowerCase().includes(searchQuery.toLowerCase());
    const emailMatch = (ad.Email || "").toLowerCase().includes(searchQuery.toLowerCase());
    const nameMatch = (ad.Name || "").toLowerCase().includes(searchQuery.toLowerCase());
    const areaMatch = (ad.Area || "").toLowerCase().includes(searchQuery.toLowerCase());
    const idMatch = (ad.adId || "").toString().includes(searchQuery);
    const matchesSearch = titleMatch || emailMatch || nameMatch || areaMatch || idMatch;

    // Category filter
    const matchesCategory =
      filterCategory === "all" || ad.category === filterCategory;

    // Deal type filter
    const matchesDealType =
      filterDealType === "all" ||
      (filterDealType === "sale" && (ad.Rent !== "Rent" && ad.Rent !== true)) ||
      (filterDealType === "rent" && (ad.Rent === "Rent" || ad.Rent === true));

    // Paid/Status filter
    const matchesStatus =
      filterStatus === "all" ||
      (filterStatus === "paid" && ad.paid === true) ||
      (filterStatus === "unpaid" && !ad.paid) ||
      (filterStatus === "removed" && ad.removed === true);

    return matchesSearch && matchesCategory && matchesDealType && matchesStatus;
  });

  // Auth Screen Render
  if (!isAuthenticated) {
    return (
      <div className="admin-login-overlay">
        
        <div className="admin-login-card">
          <div className="login-icon-circle">
            <FiLock />
          </div>
          <h2 className="admin-login-title">Admin Dashboard</h2>
          <p className="admin-login-desc">
            Please enter your administrator passcode to access listings & analytics.
          </p>
          <form onSubmit={handleLogin}>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="admin-login-input"
              autoFocus
            />
            {loginError && <div className="login-error">{loginError}</div>}
            <button type="submit" className="admin-login-btn">
              Authenticate
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard-container">
      

      {/* Main Layout containing Sidebar and Tab panels */}
      <div className="admin-main-layout">
        {/* Sidebar Panel */}
        <aside className="admin-sidebar">
          <div className="sidebar-brand">
            <FiLock /> Admin Dashboard
          </div>
          <ul className="sidebar-menu">
            <li
              className={`menu-item ${activeTab === "dashboard" ? "active" : ""}`}
              onClick={() => setActiveTab("dashboard")}
            >
              <FiPieChart /> Overview
            </li>
            <li
              className={`menu-item ${activeTab === "listings" ? "active" : ""}`}
              onClick={() => setActiveTab("listings")}
            >
              <FiFileText /> Manage Ads
            </li>
            <li
              className={`menu-item ${activeTab === "customers" ? "active" : ""}`}
              onClick={() => setActiveTab("customers")}
            >
              <FiUsers /> Customers
            </li>
            <li
              className={`menu-item ${activeTab === "leads" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("leads");
                setSelectedLeadsCompany(null);
              }}
            >
              <FiInbox /> Leads
            </li>
          </ul>
        </aside>

        {/* Content Panel */}
        <main className="admin-content-panel">
          <header className="admin-panel-header">
            <h2>
              {activeTab === "dashboard" && "Overview & Analytics"}
              {activeTab === "listings" && "Property & Ads Catalog"}
              {activeTab === "customers" && "Advertisers Registry"}
              {activeTab === "leads" && (
                selectedCompanyLeads
                  ? `Leads - ${selectedCompanyLeads.companyName}`
                  : leadsCategory === "matches"
                    ? "Property Match Leads"
                    : "Listing Leads by Company"
              )}
            </h2>
            <button className="logout-btn" onClick={handleLogout}>
              <FiLogOut /> Logout
            </button>
          </header>

          {activeTab === "leads" && !selectedCompanyLeads && (
            <div className="leads-category-tabs" role="tablist" aria-label="Lead categories">
              <button
                type="button"
                role="tab"
                aria-selected={leadsCategory === "listing"}
                className={leadsCategory === "listing" ? "active" : ""}
                onClick={() => {
                  setLeadsCategory("listing");
                  setSelectedLeadsCompany(null);
                }}
              >
                Listing Leads <span>{listingLeads.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={leadsCategory === "matches"}
                className={leadsCategory === "matches" ? "active" : ""}
                onClick={() => {
                  setLeadsCategory("matches");
                  setSelectedLeadsCompany(null);
                }}
              >
                Match Leads <span>{matchLeads.length}</span>
              </button>
            </div>
          )}

          {errorMessage && (
            <div
              style={{
                background: "#fee2e2",
                color: "#991b1b",
                padding: "12px",
                borderRadius: "8px",
                marginBottom: "20px",
                fontWeight: "600",
                fontSize: "13px"
              }}
            >
              {errorMessage}
            </div>
          )}

          {loading && (
            <div style={{ display: "flex", justifyContent: "center", margin: "3rem 0" }}>
              <span>Loading admin catalog data...</span>
            </div>
          )}

          {/* TAB 1: OVERVIEW & ANALYTICS */}
          {!loading && activeTab === "dashboard" && (
            <>
              {/* Metrics Row */}
              <section className="metrics-grid">
                <div className="metric-card">
                  <div className="metric-info">
                    <h3>{totalAdsCount}</h3>
                    <p>Total Ads</p>
                  </div>
                  <div className="metric-icon-box">
                    <FiFileText />
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-info">
                    <h3>{paidAdsCount}</h3>
                    <p>Paid Listings</p>
                  </div>
                  <div className="metric-icon-box" style={{ background: "#ecfdf5", color: "#065f46" }}>
                    <FiDollarSign />
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-info">
                    <h3>{activeAdsCount}</h3>
                    <p>Visible Ads</p>
                  </div>
                  <div className="metric-icon-box" style={{ background: "#eff6ff", color: "#1e40af" }}>
                    <FiCheck />
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-info">
                    <h3>{totalCustomersCount}</h3>
                    <p>Total Sellers</p>
                  </div>
                  <div className="metric-icon-box" style={{ background: "#faf5ff", color: "#6b21a8" }}>
                    <FiUsers />
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-info">
                    <h3>{totalLeadsCount}</h3>
                    <p>Total Leads</p>
                  </div>
                  <div className="metric-icon-box" style={{ background: "#fff7ed", color: "#9a3412" }}>
                    <FiInbox />
                  </div>
                </div>
              </section>

              {/* Analytics Section */}
              <section className="charts-container">
                {/* Category distribution */}
                <div className="chart-card">
                  <h4 className="chart-title">Real Estate Category Share ({totalProperties} Listings)</h4>
                  
                  <div className="progress-item">
                    <div className="progress-label-row">
                      <span>Villas & Houses</span>
                      <span>{houseCount} ads ({Math.round((houseCount / totalProperties) * 100)}%)</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${(houseCount / totalProperties) * 100}%`, background: "#3b82f6" }} />
                    </div>
                  </div>

                  <div className="progress-item">
                    <div className="progress-label-row">
                      <span>Apartments</span>
                      <span>{apartmentCount} ads ({Math.round((apartmentCount / totalProperties) * 100)}%)</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${(apartmentCount / totalProperties) * 100}%`, background: "#10b981" }} />
                    </div>
                  </div>

                  <div className="progress-item">
                    <div className="progress-label-row">
                      <span>Beachfront Plots / Land</span>
                      <span>{plotCount} ads ({Math.round((plotCount / totalProperties) * 100)}%)</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${(plotCount / totalProperties) * 100}%`, background: "#f59e0b" }} />
                    </div>
                  </div>

                  <div className="progress-item">
                    <div className="progress-label-row">
                      <span>Commercial / Businesses</span>
                      <span>{businessCount} ads ({Math.round((businessCount / totalProperties) * 100)}%)</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${(businessCount / totalProperties) * 100}%`, background: "#8b5cf6" }} />
                    </div>
                  </div>
                </div>

                {/* Deal Type comparison */}
                <div className="chart-card">
                  <h4 className="chart-title">Deal Type Ratio (For Sale vs For Rent)</h4>
                  <p style={{ fontSize: "12.5px", color: "#64748b", margin: "0 0 10px 0", lineHeight: "1.4" }}>
                    Compare property deals currently listed. Shows total commercial volume distribution.
                  </p>
                  
                  <div className="segment-bar">
                    <div className="segment-fill" style={{ width: `${(saleCount / totalDeals) * 100}%`, background: "#013a17" }}>
                      {saleCount > 0 && `Sale (${Math.round((saleCount / totalDeals) * 100)}%)`}
                    </div>
                    <div className="segment-fill" style={{ width: `${(rentCount / totalDeals) * 100}%`, background: "#0b8b3a" }}>
                      {rentCount > 0 && `Rent (${Math.round((rentCount / totalDeals) * 100)}%)`}
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: "16px", fontSize: "12.5px" }}>
                    <div>
                      <span style={{ display: "inline-block", width: "12px", height: "12px", background: "#013a17", borderRadius: "3px", marginRight: "6px" }} />
                      <strong>For Sale:</strong> {saleCount} properties
                    </div>
                    <div>
                      <span style={{ display: "inline-block", width: "12px", height: "12px", background: "#0b8b3a", borderRadius: "3px", marginRight: "6px" }} />
                      <strong>For Rent:</strong> {rentCount} properties
                    </div>
                  </div>

                  <div style={{ marginTop: "24px", padding: "12px", background: "#f8fafc", borderRadius: "10px", fontSize: "12.5px" }}>
                    <strong>Note:</strong> Total ads catalog contains <strong>{vehicleAds.length}</strong> vehicle legacy records which are omitted from real estate ratios.
                  </div>
                </div>
              </section>
            </>
          )}

          {/* TAB 2: MANAGE ADS LIST */}
          {!loading && activeTab === "listings" && (
            <div className="data-card">
              {/* Controls bar */}
              <div className="data-header-row">
                <div className="search-wrapper">
                  <FiSearch className="search-icon-fixed" />
                  <input
                    type="text"
                    placeholder="Search ID, Title, Email, Name, Area..."
                    className="search-input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="filters-wrapper">
                  {/* Category Filter */}
                  <select
                    className="filter-select"
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                  >
                    <option value="all">All Categories</option>
                    <option value="House">Houses/Villas</option>
                    <option value="Apartment">Apartments</option>
                    <option value="Hand">Plots/Land</option>
                    <option value="Land">Partner Land</option>
                    <option value="Business">Businesses</option>
                    <option value="Car">Cars</option>
                    <option value="Motorcycle">Motorcycles</option>
                  </select>

                  {/* Deal Type Filter */}
                  <select
                    className="filter-select"
                    value={filterDealType}
                    onChange={(e) => setFilterDealType(e.target.value)}
                  >
                    <option value="all">All Deals</option>
                    <option value="sale">For Sale</option>
                    <option value="rent">For Rent</option>
                  </select>

                  {/* Payment/Visibility Status Filter */}
                  <select
                    className="filter-select"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="paid">Paid Only</option>
                    <option value="unpaid">Unpaid Only</option>
                    <option value="removed">Removed Only</option>
                  </select>
                </div>
              </div>

              {/* Desktop Table View */}
              <div className="table-responsive">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Image</th>
                      <th>adId</th>
                      <th>Title</th>
                      <th>Location</th>
                      <th>Price</th>
                      <th>Advertiser</th>
                      <th>Payment</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredListings.length > 0 ? (
                      filteredListings.map((ad) => {
                        let imageUrl = "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=80&h=80";
                        if (ad.url) {
                          if (Array.isArray(ad.url) && ad.url.length > 0) imageUrl = ad.url[0];
                          else if (typeof ad.url === "string") imageUrl = ad.url;
                        } else if (ad.uri) {
                          imageUrl = ad.uri;
                        }

                        const adPrice = ad.price || ad.Price || "0";
                        const isPartnerListing = ad.isPartnerAgency || ad.partnerSlug;
                        const isReadOnlyPartnerFeed = false;
                        const displayedPrice = adPrice && adPrice.toString().startsWith("$")
                          ? adPrice
                          : Number(adPrice) > 0
                            ? `$${Number(adPrice).toLocaleString()}`
                            : adPrice || "Price on Request";

                        return (
                          <tr key={ad.id}>
                            <td>
                              <img src={imageUrl} className="thumbnail-img" alt="Listing" />
                            </td>
                            <td style={{ fontWeight: "700" }}>{ad.adId || "N/A"}</td>
                            <td style={{ fontWeight: "600", maxWidth: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {ad.Title || "No Title"}
                              {isPartnerListing && (
                                <div style={{ color: "#b45309", fontSize: "10px", marginTop: "3px" }}>Partner Agency</div>
                              )}
                            </td>
                            <td>{ad.Area || "N/A"}</td>
                            <td style={{ fontWeight: "700" }}>
                              {displayedPrice}
                            </td>
                            <td>
                              <div style={{ fontWeight: "600", fontSize: "12.5px" }}>{ad.Name || "Private Seller"}</div>
                              <div style={{ fontSize: "11px", color: "#64748b" }}>{ad.Email || "No Email"}</div>
                            </td>
                            <td>
                              <span
                                className={`status-badge ${ad.paid ? "paid" : "unpaid"}`}
                                style={{ cursor: isReadOnlyPartnerFeed ? "default" : "pointer" }}
                                onClick={() => handleTogglePaid(ad.id, ad.paid)}
                                title={isReadOnlyPartnerFeed ? "Managed by partner feed" : "Click to toggle Payment status"}
                              >
                                {ad.paid ? "Paid" : "Unpaid"}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`status-badge ${ad.removed ? "removed" : "paid"}`}
                                style={{ cursor: isReadOnlyPartnerFeed ? "default" : "pointer", background: ad.removed ? "#fee2e2" : "#e0f2fe", color: ad.removed ? "#991b1b" : "#0369a1" }}
                                onClick={() => handleToggleRemoved(ad.id, ad.removed)}
                                title={isReadOnlyPartnerFeed ? "Managed by partner feed" : "Click to toggle Visibility status"}
                              >
                                {ad.removed ? "Hidden" : "Live"}
                              </span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              {isReadOnlyPartnerFeed ? (
                                ad.externalUrl && (
                                  <a
                                    className="action-btn-circle edit"
                                    href={ad.externalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Open partner listing"
                                  >
                                    <FiLink />
                                  </a>
                                )
                              ) : (
                                <>
                                  <button
                                    className="action-btn-circle edit"
                                    onClick={() => openEditModal(ad)}
                                    title="Edit ad details"
                                  >
                                    <FiEdit2 />
                                  </button>
                                  <button
                                    className="action-btn-circle delete"
                                    onClick={() => handlePermanentDelete(ad.id)}
                                    title="Permanently delete from database"
                                  >
                                    <FiTrash2 />
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="9" style={{ textAlign: "center", padding: "30px", color: "#64748b" }}>
                          No listings match the search query or active filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: CUSTOMERS VIEW */}
          {!loading && activeTab === "customers" && (
            <div className="customers-grid">
              {customersList.map((customer, idx) => {
                const isMultiSeller = customer.listings.length > 1;
                return (
                  <div className="customer-card" key={idx}>
                    <div className="customer-card-header">
                      <h4 className="customer-name">{customer.name}</h4>
                      <span className={`customer-listings-count ${isMultiSeller ? "multi" : "single"}`}>
                        {customer.listings.length} {customer.listings.length === 1 ? "ad" : "ads"}
                      </span>
                    </div>

                    <div className="customer-details">
                      <span>
                        <FiMail /> {customer.email}
                      </span>
                      <span>
                        <FiPhone /> {customer.phone}
                      </span>
                    </div>

                    <div className="customer-listings-list">
                      <div style={{ fontWeight: "700", fontSize: "11px", color: "#64748b", marginBottom: "6px", textTransform: "uppercase" }}>
                        Seller's Ads Catalog:
                      </div>
                      {customer.listings.map((item, itemIdx) => (
                        <div key={itemIdx} className="customer-listing-link">
                          <span style={{ maxWidth: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {item.Title || "No Title"}
                          </span>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <span style={{ fontSize: "10.5px", color: "#64748b" }}>ID: {item.adId}</span>
                            <span
                              style={{ cursor: "pointer", color: "#013a17", fontSize: "12px" }}
                              onClick={() => openEditModal(item)}
                              title="Edit Ad Details"
                            >
                              <FiEdit2 />
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: LEADS VIEW */}
          {!loading && activeTab === "leads" && leadsCategory === "listing" && !selectedCompanyLeads && (
            <>
              {leadsLoading && (
                <div style={{ display: "flex", justifyContent: "center", margin: "3rem 0" }}>
                  <span>Loading leads...</span>
                </div>
              )}

              {!leadsLoading && leadsByCompanyList.length === 0 && (
                <div className="leads-empty-state">
                  No leads have been submitted yet.
                </div>
              )}

              {!leadsLoading && leadsByCompanyList.length > 0 && (
                <div className="leads-companies-grid">
                  {leadsByCompanyList.map((company, idx) => {
                    const latestLead = company.leads[0];
                    return (
                      <div
                        className="lead-company-card"
                        key={idx}
                        onClick={() => setSelectedLeadsCompany(company.companyEmail)}
                      >
                        <div className="lead-company-card-header">
                          <h4 className="lead-company-name">{company.companyName}</h4>
                          <span className="lead-company-count-badge">
                            {company.leads.length} {company.leads.length === 1 ? "lead" : "leads"}
                          </span>
                        </div>
                        <div className="lead-company-email">
                          <FiMail /> {company.companyEmail}
                        </div>
                        {latestLead && (
                          <div className="lead-company-latest">
                            Latest: {formatLeadDate(latestLead.createdAt)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {!loading && activeTab === "leads" && leadsCategory === "matches" && !selectedCompanyLeads && (
            <>
              {leadsLoading && (
                <div style={{ display: "flex", justifyContent: "center", margin: "3rem 0" }}>
                  <span>Loading match leads...</span>
                </div>
              )}

              {!leadsLoading && matchLeads.length === 0 && (
                <div className="leads-empty-state">
                  No property match requests have been submitted yet.
                </div>
              )}

              {!leadsLoading && matchLeads.length > 0 && (
                <div className="leads-list">
                  {matchLeads.map((lead) => {
                    const budgetAmount = Number(lead.budget);
                    const budgetLabel = Number.isFinite(budgetAmount) && budgetAmount > 0
                      ? `$${budgetAmount.toLocaleString("en-US")} USD`
                      : "Not specified";

                    return (
                      <article className="lead-item-card match-lead-card" key={lead.id}>
                        <div className="lead-item-header">
                          <div>
                            <p className="lead-item-title">Property match request</p>
                            <span className="match-lead-badge">Match lead · {lead.offer || "Property search"}</span>
                          </div>
                          <div className="lead-item-date">
                            <FiCalendar /> {formatLeadDate(lead.createdAt)}
                          </div>
                        </div>

                        <div className="lead-item-body">
                          <span><strong>Name:</strong>&nbsp;{lead.userName || "Not provided"}</span>
                          <span><FiMail /> <a href={`mailto:${lead.userEmail}`}>{lead.userEmail}</a></span>
                          <span>
                            <FiPhone />
                            {lead.userPhone
                              ? <a href={`tel:${lead.userPhone}`}>{lead.userPhone}</a>
                              : "Not provided"}
                          </span>
                          <span><strong>Area:</strong>&nbsp;{lead.area || "Not specified"}</span>
                          <span><strong>Budget:</strong>&nbsp;{budgetLabel}</span>
                          <span><strong>Timeline:</strong>&nbsp;{lead.timeframe || "Not specified"}</span>
                        </div>

                        {lead.userMessage && (
                          <div className="lead-item-message">
                            <strong>Request details</strong>
                            <br />
                            {lead.userMessage}
                          </div>
                        )}
                        <div className="match-lead-id">Lead ID: {lead.id}</div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB 4: LEADS VIEW - SINGLE COMPANY DETAIL */}
          {!loading && activeTab === "leads" && selectedCompanyLeads && (
            <>
              <button className="leads-back-btn" onClick={() => setSelectedLeadsCompany(null)}>
                <FiArrowLeft /> Back to all companies
              </button>

              <div className="leads-list">
                {selectedCompanyLeads.leads.map((lead, idx) => (
                  <div className="lead-item-card" key={idx}>
                    <div className="lead-item-header">
                      <div>
                        <p className="lead-item-title">
                          <a href={lead.listingUrl} target="_blank" rel="noopener noreferrer">
                            {lead.listingTitle || "Untitled listing"}
                          </a>
                        </p>
                        <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                          <FiLink /> Property Ref: {lead.listingId || "N/A"}
                        </div>
                      </div>
                      <div className="lead-item-date">
                        <FiCalendar /> {formatLeadDate(lead.createdAt)}
                      </div>
                    </div>

                    <div className="lead-item-body">
                      <span><strong>Name:</strong>&nbsp;{lead.userName}</span>
                      <span><FiMail /> {lead.userEmail}</span>
                      <span><FiPhone /> {lead.userPhone || "Not provided"}</span>
                    </div>

                    {lead.userMessage && (
                      <div className="lead-item-message">{lead.userMessage}</div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </main>
      </div>

      {/* EDIT MODAL DIALOG POPUP */}
      {editingAd && (
        <div className="modal-overlay">
          <div className="modal-content-box">
            <header className="modal-header">
              <h3>Edit Listing Details (Firestore Document: {editingAd.id})</h3>
              <FiX style={{ cursor: "pointer", fontSize: "18px" }} onClick={closeEditModal} />
            </header>
            <form onSubmit={handleSaveEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-field-group">
                    <label htmlFor="adId">Ad ID (Duplicate Checker)</label>
                    <input
                      type="number"
                      name="adId"
                      value={editFormData.adId}
                      onChange={handleEditChange}
                      className="form-field-input"
                      required
                    />
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="Title">Property Title</label>
                    <input
                      type="text"
                      name="Title"
                      value={editFormData.Title}
                      onChange={handleEditChange}
                      className="form-field-input"
                      required
                    />
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="price">Price ($ or text)</label>
                    <input
                      type="text"
                      name="price"
                      value={editFormData.price}
                      onChange={handleEditChange}
                      className="form-field-input"
                      required
                    />
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="Area">Area / Location</label>
                    <input
                      type="text"
                      name="Area"
                      value={editFormData.Area}
                      onChange={handleEditChange}
                      className="form-field-input"
                      required
                    />
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="Name">Seller Name</label>
                    <input
                      type="text"
                      name="Name"
                      value={editFormData.Name}
                      onChange={handleEditChange}
                      className="form-field-input"
                    />
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="Email">Seller Email</label>
                    <input
                      type="email"
                      name="Email"
                      value={editFormData.Email}
                      onChange={handleEditChange}
                      className="form-field-input"
                    />
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="Phone">Seller Phone</label>
                    <input
                      type="text"
                      name="Phone"
                      value={editFormData.Phone}
                      onChange={handleEditChange}
                      className="form-field-input"
                    />
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="WhatsApp">WhatsApp</label>
                    <input
                      type="text"
                      name="WhatsApp"
                      value={editFormData.WhatsApp}
                      onChange={handleEditChange}
                      className="form-field-input"
                    />
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="category">Category</label>
                    <select
                      name="category"
                      value={editFormData.category}
                      onChange={handleEditChange}
                      className="form-field-input"
                      required
                    >
                      <option value="House">House</option>
                      <option value="Apartment">Apartment</option>
                      <option value="Hand">Plot</option>
                      <option value="Business">Business</option>
                      <option value="Car">Car</option>
                      <option value="Motorcycle">Motorcycle</option>
                      <option value="Scooter">Scooter</option>
                      <option value="Bicycle">Bicycle</option>
                    </select>
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="adType">Ad Type Group</label>
                    <select
                      name="adType"
                      value={editFormData.adType}
                      onChange={handleEditChange}
                      className="form-field-input"
                      required
                    >
                      <option value="Properties">Properties</option>
                      <option value="Vehicle">Vehicle</option>
                    </select>
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="isCompany">Advertiser Type</label>
                    <select
                      name="isCompany"
                      value={editFormData.isCompany.toString()}
                      onChange={handleEditChange}
                      className="form-field-input"
                    >
                      <option value="false">Private</option>
                      <option value="true">Company</option>
                    </select>
                  </div>

                  <div className="form-field-group" style={{ gridColumn: "span 2", marginTop: "10px" }}>
                    <div style={{ display: "flex", gap: "20px" }}>
                      <label className="form-checkbox-label">
                        <input
                          type="checkbox"
                          name="Sell"
                          checked={editFormData.Sell}
                          onChange={handleEditChange}
                        />
                        For Sale
                      </label>

                      <label className="form-checkbox-label">
                        <input
                          type="checkbox"
                          name="Rent"
                          checked={editFormData.Rent}
                          onChange={handleEditChange}
                        />
                        For Rent
                      </label>

                      <label className="form-checkbox-label">
                        <input
                          type="checkbox"
                          name="paid"
                          checked={editFormData.paid}
                          onChange={handleEditChange}
                        />
                        Paid (Live)
                      </label>

                      <label className="form-checkbox-label">
                        <input
                          type="checkbox"
                          name="removed"
                          checked={editFormData.removed}
                          onChange={handleEditChange}
                        />
                        Hidden (Removed)
                      </label>
                    </div>
                  </div>

                  {/* Main Image Management Section */}
                  <div className="form-field-group" style={{ gridColumn: "span 2", background: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                    <label style={{ fontWeight: "700", color: "#013a17", display: "block", marginBottom: "8px" }}>
                      Main Image Management
                    </label>
                    <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center" }}>
                      {editFormData.uri ? (
                        <div style={{ position: "relative" }}>
                          <img
                            src={editFormData.uri}
                            alt="Main preview"
                            style={{ width: "90px", height: "90px", borderRadius: "8px", objectFit: "cover", border: "1px solid #cbd5e1" }}
                          />
                          <span style={{ position: "absolute", bottom: "4px", left: "4px", background: "rgba(0,0,0,0.6)", color: "#fff", fontSize: "9px", padding: "2px 6px", borderRadius: "4px" }}>
                            Current Main
                          </span>
                        </div>
                      ) : (
                        <div style={{ width: "90px", height: "90px", borderRadius: "8px", background: "#e2e8f0", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "11px", textAlign: "center", padding: "10px", boxSizing: "border-box" }}>
                          No image
                        </div>
                      )}

                      <div style={{ flex: 1, minWidth: "200px" }}>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageFileChange}
                          style={{ fontSize: "12px", width: "100%" }}
                        />
                        {uploadFile && (
                          <button
                            type="button"
                            onClick={handleImageUpload}
                            className="modal-btn save"
                            style={{ marginTop: "10px", padding: "6px 12px", fontSize: "12px", width: "auto" }}
                            disabled={uploading}
                          >
                            {uploading ? `Uploading ${uploadPercent}%` : "Upload as Main Image"}
                          </button>
                        )}
                        {uploading && (
                          <div style={{ fontSize: "11px", color: "#013a17", marginTop: "6px", fontWeight: "600" }}>
                            Uploading: {uploadPercent}% completed...
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="form-field-group" style={{ gridColumn: "span 2" }}>
                    <label htmlFor="Text">Description</label>
                    <textarea
                      name="Text"
                      value={editFormData.Text}
                      onChange={handleEditChange}
                      className="form-field-input"
                      rows="4"
                      style={{ fontFamily: "inherit" }}
                    />
                  </div>
                </div>
              </div>
              <footer className="modal-footer">
                <button type="button" className="modal-btn cancel" onClick={closeEditModal}>
                  Cancel
                </button>
                <button type="submit" className="modal-btn save">
                  Save Changes
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashBoard;
