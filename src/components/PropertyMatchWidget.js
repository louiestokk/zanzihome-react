"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import MatchRequestStepper from "./MatchRequestStepper";

const HIDDEN_PATHS = new Set([
  "/admin-dashboard_user_admin_dash",
  "/admin-login",
  "/boost-listing",
  "/car-rental-zanzibar",
  "/checkout",
  "/contact",
  "/list-your-property-zanzibar",
  "/payments",
  "/payments-instructions",
  "/rental-owner",
  "/taxi-zanzibar",
  "/tours-zanzibar",
]);

const HIDDEN_PATH_PREFIXES = ["/cars/", "/edit/property/user/", "/profile/"];

export default function PropertyMatchWidget() {
  const pathname = usePathname() || "/";
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const isHidden =
    HIDDEN_PATHS.has(normalizedPath) ||
    normalizedPath === "/profile" ||
    HIDDEN_PATH_PREFIXES.some((prefix) => normalizedPath.startsWith(prefix));
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (isHidden) setIsOpen(false);
  }, [isHidden]);

  useEffect(() => {
    if (!isOpen || isHidden) return undefined;

    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, [isOpen, isHidden]);

  if (isHidden) return null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="property-match-trigger"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      >
        <span aria-hidden="true" style={{fontSize:"18px"}}>💬</span>
        <span>Get free property matches</span>
        <span className="property-match-trigger-time">~1 min</span>
      </button>

      {isOpen && (
        <div
          className="property-match-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <section
            ref={dialogRef}
            className="property-match-dialog property-match-chat-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Zanzihome Assistant"
            tabIndex={-1}
          >
            <button
              ref={closeButtonRef}
              type="button"
              className="property-match-close"
              aria-label="Close property match form"
              onClick={() => setIsOpen(false)}
            >
              &times;
            </button>
            <MatchRequestStepper chatMode />
          </section>
        </div>
      )}
    </>
  );
}
