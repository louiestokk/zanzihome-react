"use client";

import React, { useState, useRef, useEffect, useId } from "react";

const MatchRequestStepper = () => {
  const idPrefix = useId();
  const [step, setStep] = useState(1);
  const [offer, setOffer] = useState(""); // "Buy" or "Rent"
  const [area, setArea] = useState("");
  const [budget, setBudget] = useState("");
  const [timeframe, setTimeframe] = useState(""); // "Immediately", "1-3 months", "3+ months"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Autocomplete state
  const [areaInput, setAreaInput] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const autocompleteRef = useRef(null);

  const zanzibarAreas = [
    "Flexible / Any area",
    "Stone Town", "Paje", "Nungwi", "Jambiani", "Kendwa", "Bwejuu", 
    "Kiwengwa", "Matemwe", "Uroa", "Fumba", "Bububu", "Chwaka", 
    "Kizimkazi", "Michamvi", "Makunduchi", "Mbweni", "Chukwani", 
    "Pongwe", "Pwani Mchangani", "Fumba Town", "Mangapwani", 
    "Mkokotoni", "Kisauni", "Fuoni", "Mwanakwerekwe", "Mwera", "Mtoni",
    "Uzi Island", "Changuu Island", "Chumbe Island", "Kama", "Chuini"
  ].sort();

  // Close autocomplete list when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Update suggestions when user types
  const handleAreaChange = (e) => {
    const value = e.target.value;
    setAreaInput(value);
    setArea(""); // Reset finalized selection while typing
    
    if (value.trim().length > 0) {
      const filtered = zanzibarAreas.filter((item) =>
        item.toLowerCase().includes(value.toLowerCase())
      );
      setSuggestions(filtered);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const selectSuggestion = (selected) => {
    setAreaInput(selected);
    setArea(selected);
    setShowSuggestions(false);
    setErrorMsg("");
  };

  const handleNext = () => {
    if (step === 1 && !offer) {
      setErrorMsg("Please select whether you want to Rent or Buy.");
      return;
    }
    if (step === 2 && !area) {
      setErrorMsg("Please select or search for an area.");
      return;
    }
    if (step === 3 && !timeframe) {
      setErrorMsg("Please select when you plan to move.");
      return;
    }
    setErrorMsg("");
    setStep(step + 1);
  };

  const handleBack = () => {
    setErrorMsg("");
    setStep(step - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setErrorMsg("Please enter your name and email address.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const response = await fetch("/api/match-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userName: name.trim(),
          userEmail: email.trim(),
          userPhone: whatsapp.trim(),
          offer,
          area,
          budget: budget || "No budget specified",
          timeframe,
          sourcePath: window.location.pathname,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        if (result?.saved) {
          setSubmitted(true);
          setErrorMsg(result.error || "Your request was saved, but we could not notify our team by email.");
          return;
        }
        throw new Error(result?.error || "Something went wrong. Please try again.");
      }
      if (result?.warning) setErrorMsg(result.warning);
      setSubmitted(true);
    } catch (err) {
      console.error("Property match request failed:", err);
      setErrorMsg(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="match-stepper-container">
      

      {/* Left Column - Desktop Service Info */}
      <div className="info-column">
        <h3 className="info-title">Tell Us What You Are Looking For</h3>
        <p className="info-subtitle">
          Share your budget and preferred area. Our team will review your request and help you find suitable properties.
        </p>

        <div className="benefits-list">
          <div className="benefit-item">
            <div className="benefit-icon-wrapper">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <div className="benefit-content">
              <h4 style={{color:'white'}}>One short request</h4>
              <p style={{opacity: '1', color: 'white'}}>Tell us the main details once, instead of contacting multiple listings.</p>
            </div>
          </div>

          <div className="benefit-item">
            <div className="benefit-icon-wrapper">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <div className="benefit-content">
              <h4 style={{color:'white'}}>No fee to ask</h4>
              <p style={{opacity: '1', color: 'white'}}>Submitting a property-match request is free and does not commit you to a purchase.</p>
            </div>
          </div>

          <div className="benefit-item">
            <div className="benefit-icon-wrapper">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <div className="benefit-content">
              <h4  style={{color:'white'}}>A real team reviews it</h4>
              <p style={{opacity: '1', color: 'white'}}>We will use your preferences to respond to your property request.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column - Form / Stepper */}
      <div className="form-column">
        {!submitted ? (
          <>
            <div className="stepper-header">
                <h2>Get Your Free Property Matches</h2>
                <p>Tell us what you need. It takes about a minute and there is no obligation.</p>
            </div>

            <div className="progress-indicator">
              <div className={`progress-dot ${step === 1 ? "active" : ""}`} />
              <div className={`progress-dot ${step === 2 ? "active" : ""}`} />
              <div className={`progress-dot ${step === 3 ? "active" : ""}`} />
              <div className={`progress-dot ${step === 4 ? "active" : ""}`} />
            </div>

            {errorMsg && <div className="stepper-error">{errorMsg}</div>}

            <div className="step-content">
              {step === 1 && (
                <div className="input-group">
                  <label>I want to:</label>
                  <div className="pill-selection">
                    <button
                      type="button"
                      className={`pill-btn ${offer === "Rent" ? "selected" : ""}`}
                      onClick={() => {
                        setOffer("Rent");
                        setErrorMsg("");
                      }}
                    >
                      Rent Property
                    </button>
                    <button
                      type="button"
                      className={`pill-btn ${offer === "Buy" ? "selected" : ""}`}
                      onClick={() => {
                        setOffer("Buy");
                        setErrorMsg("");
                      }}
                    >
                      Buy Property
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="input-group" ref={autocompleteRef}>
                  <label htmlFor={`${idPrefix}-area-search-input`}>Preferred Area in Zanzibar:</label>
                  <div className="autocomplete-container">
                    <input
                      type="text"
                      id={`${idPrefix}-area-search-input`}
                      className="stepper-input"
                      placeholder="Type area e.g. Paje, Nungwi, Stone Town..."
                      value={areaInput}
                      onChange={handleAreaChange}
                      onFocus={() => {
                        if (areaInput.trim().length > 0) {
                          setShowSuggestions(true);
                        }
                      }}
                      autoComplete="off"
                    />
                    {showSuggestions && (
                      <ul className="suggestions-list">
                        {suggestions.length > 0 ? (
                          suggestions.map((item, index) => (
                            <li
                              key={index}
                              className="suggestion-item"
                              onClick={() => selectSuggestion(item)}
                            >
                              {item}
                            </li>
                          ))
                        ) : (
                          <li className="no-suggestions">No areas match search</li>
                        )}
                      </ul>
                    )}
                  </div>

                  {area && (
                    <div className="selected-area-badge">
                      <span>✓ Area: <strong>{area}</strong></span>
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <>
                  <div className="input-group">
                    <label htmlFor={`${idPrefix}-budget-input`}>Max Budget (USD $, optional):</label>
                    <input
                      type="number"
                      id={`${idPrefix}-budget-input`}
                      className="stepper-input"
                      placeholder="Enter maximum budget in USD"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label>When do you plan to move?</label>
                    <div className="pill-selection">
                      {["Immediately", "1-3 Months", "3+ Months", "Just exploring"].map((time) => (
                        <button
                          key={time}
                          type="button"
                          className={`pill-btn ${timeframe === time ? "selected" : ""}`}
                          onClick={() => {
                            setTimeframe(time);
                            setErrorMsg("");
                          }}
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <div className="input-group">
                    <label htmlFor={`${idPrefix}-name-input`}>Your Name:</label>
                    <input
                      type="text"
                      id={`${idPrefix}-name-input`}
                      className="stepper-input"
                      placeholder="Your name"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label htmlFor={`${idPrefix}-email-input`}>Your Email Address:</label>
                    <input
                      type="email"
                      id={`${idPrefix}-email-input`}
                      className="stepper-input"
                      placeholder="example@mail.com"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label htmlFor={`${idPrefix}-whatsapp-input`}>WhatsApp Number (optional):</label>
                    <input
                      type="tel"
                      id={`${idPrefix}-whatsapp-input`}
                      className="stepper-input"
                      placeholder="e.g. +255 773 749 776"
                      autoComplete="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="stepper-footer">
              {step > 1 ? (
                <button type="button" className="btn-stepper secondary" onClick={handleBack}>
                  Back
                </button>
              ) : (
                <div />
              )}

              {step < 4 ? (
                <button type="button" className="btn-stepper primary" onClick={handleNext}>
                  Next Step
                </button>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  className="btn-stepper primary"
                  onClick={handleSubmit}
                >
                  {loading ? "Sending request..." : "Get My Free Matches"}
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="success-step">
            <div style={{ fontSize: "40px", marginBottom: "8px" }}>📬</div>
            <h3>Thank you, {name}!</h3>
            <p>
              Your property request has been received. Our team will review your preferences and get back to you.
            </p>
            {errorMsg && <p className="stepper-submission-warning">{errorMsg}</p>}
          </div>
        )}
      </div>
    </div>
  );
};

export default MatchRequestStepper;
