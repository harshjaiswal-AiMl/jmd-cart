"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search, LocateFixed, MapPin, X } from "lucide-react";
import { motion } from "framer-motion";
import { qcColors, qcRadii, qcTypography } from "@/design-system/video-tokens";

export default function MapPinPage() {
  const router = useRouter();
  const [searchText, setSearchText] = useState("");
  const [showTooltip, setShowTooltip] = useState(true);
  const [loadingPin, setLoadingPin] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [pinTitle, setPinTitle] = useState("Block C");
  const [pinAddress, setPinAddress] = useState(
    "Station Road, Purab Bazar, Saharsa, Bihar 852201"
  );

  const triggerLookup = (customArea?: string) => {
    setLoadingPin(true);
    setTimeout(() => {
      if (customArea?.trim()) {
        setPinTitle(customArea.trim());
        setPinAddress(`${customArea.trim()}, Saharsa Town, Bihar 852201`);
      } else {
        setPinTitle("Block C");
        setPinAddress("Station Road, Purab Bazar, Saharsa, Bihar 852201");
      }
      setLoadingPin(false);
    }, 550);
  };

  useEffect(() => {
    triggerLookup();
  }, []);

  const handleUseCurrentGps = () => {
    setLoadingPin(true);
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const res = await fetch(
              `/api/store/geo/reverse?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`
            );
            if (res.ok) {
              const data = await res.json();
              if (data.area || data.city) {
                setPinTitle(data.area || data.city || "Current Location");
                setPinAddress(
                  [data.area, data.city, data.state, data.pincode]
                    .filter(Boolean)
                    .join(", ")
                );
              }
            }
          } catch {
            // keep default fallback
          } finally {
            setLoadingPin(false);
          }
        },
        () => triggerLookup()
      );
    } else {
      triggerLookup();
    }
  };

  const handleConfirm = () => {
    if (loadingPin) return;
    setConfirming(true);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        "jmd_selected_location",
        JSON.stringify({
          label: pinTitle,
          address: pinAddress,
          eta: "11 mins",
        })
      );
    }
    // 400ms crossfade back to Home
    setTimeout(() => {
      router.push("/store");
    }, 400);
  };

  return (
    <motion.div
      animate={{ opacity: confirming ? 0 : 1 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen max-w-[480px] mx-auto relative flex flex-col justify-between overflow-hidden"
      style={{
        backgroundColor: "#E6ECF5",
        color: qcColors.text1,
        fontFamily: qcTypography.fontFamily,
      }}
    >
      {/* Full-bleed interactive street-grid map */}
      <div
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        onMouseUp={() => triggerLookup(searchText)}
        onTouchEnd={() => triggerLookup(searchText)}
      >
        <svg viewBox="0 0 480 800" className="w-full h-full object-cover" aria-hidden="true">
          <rect width="480" height="800" fill="#EAEFF6" />
          <path d="M0 120 L480 80 M0 260 L480 210 M0 410 L480 370 M0 560 L480 510 M90 0 L150 800 M260 0 L310 800 M390 0 L430 800" stroke="#FFFFFF" strokeWidth="14" fill="none" />
          <rect x="290" y="130" width="90" height="75" rx="12" fill="#D4EDDA" />
          <rect x="45" y="300" width="110" height="85" rx="12" fill="#D4EDDA" />
        </svg>
      </div>

      {/* Top Floating Back Button + Search Field */}
      <header className="relative z-10 px-4 pt-4 flex items-center gap-2.5">
        <Link
          href="/store/location"
          aria-label="Back to locations"
          className="w-11 h-11 shrink-0 rounded-full bg-white shadow-md flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            triggerLookup(searchText);
          }}
          className="flex-1 h-11 px-3.5 bg-white shadow-md flex items-center gap-2"
          style={{ borderRadius: qcRadii.search }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: qcColors.text2 }} />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search an area or landmark..."
            className="w-full bg-transparent text-[13px] outline-none"
          />
        </form>
      </header>

      {/* Center Blue Pin with 1.6s Pulsing Ring + Black Tooltip */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center pointer-events-none">
        {showTooltip && (
          <div
            className="mb-3 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white flex items-center gap-2 shadow-lg pointer-events-auto"
            style={{ backgroundColor: qcColors.text1 }}
          >
            <span>Move the pin to change location</span>
            <button
              type="button"
              aria-label="Dismiss tooltip"
              onClick={() => setShowTooltip(false)}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="relative flex items-center justify-center">
          <motion.span
            animate={{ scale: [1, 2.2], opacity: [0.45, 0] }}
            transition={{ repeat: Infinity, duration: 1.6, ease: "easeOut" }}
            className="absolute w-12 h-12 rounded-full"
            style={{ backgroundColor: qcColors.primaryBlue }}
          />
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg border-2 border-white"
            style={{ backgroundColor: qcColors.primaryBlue }}
          >
            <MapPin className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Bottom Controls: Current Location Pill + Sheet */}
      <div className="relative z-10 space-y-3">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleUseCurrentGps}
            className="px-4 py-2 rounded-full bg-white shadow-md text-[12px] font-bold flex items-center gap-1.5"
            style={{ color: qcColors.primaryBlue }}
          >
            <LocateFixed className="w-4 h-4" />
            <span>Current location</span>
          </button>
        </div>

        <section
          className="bg-white p-5 space-y-4 shadow-[0_-6px_24px_rgba(0,0,0,0.08)]"
          style={{
            borderTopLeftRadius: "20px",
            borderTopRightRadius: "20px",
          }}
        >
          {loadingPin ? (
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 mt-0.5 shrink-0" style={{ color: qcColors.primaryBlue }} />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-28 rounded bg-gray-200 animate-pulse" />
                  <div className="h-3 w-full rounded bg-gray-100 animate-pulse" />
                </div>
              </div>
              <button
                type="button"
                disabled
                className="w-full h-12 rounded-xl text-[14px] font-bold bg-gray-200 text-gray-400 cursor-not-allowed"
              >
                Confirm &amp; proceed
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 mt-0.5 shrink-0" style={{ color: qcColors.primaryBlue }} />
                <div className="min-w-0">
                  <p className="text-[16px] font-extrabold">{pinTitle}</p>
                  <p className="text-[12px] leading-[17px] line-clamp-2 mt-0.5" style={{ color: qcColors.text2 }}>
                    {pinAddress}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="w-full h-12 rounded-xl text-[14px] font-bold text-white transition-transform active:scale-[0.98]"
                style={{ backgroundColor: qcColors.primaryBlue }}
              >
                Confirm &amp; proceed
              </button>
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
}
