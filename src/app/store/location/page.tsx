"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Search,
  LocateFixed,
  Plus,
  Navigation,
  Briefcase,
  Home,
  MoreVertical,
  ChevronDown,
} from "lucide-react";
import { qcColors, qcRadii, qcTypography } from "@/design-system/video-tokens";

interface SavedAddr {
  id: string;
  name: string;
  type: "HOME" | "WORK" | "OTHER";
  addressLine: string;
  area: string;
  city: string;
  pincode: string;
  distanceLabel?: string;
}

export default function SelectLocationPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [addresses, setAddresses] = useState<SavedAddr[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    fetch("/api/store/v1/account/addresses")
      .then((r) => (r.ok ? r.json() : { addresses: [] }))
      .then((d) => {
        const list = (d.addresses || d.items || []) as SavedAddr[];
        setAddresses(list);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = addresses.filter((a) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      a.name.toLowerCase().includes(q) ||
      a.addressLine.toLowerCase().includes(q) ||
      a.area.toLowerCase().includes(q) ||
      a.city.toLowerCase().includes(q)
    );
  });

  const visibleList = showAll ? filtered : filtered.slice(0, 4);

  const selectAddress = (label: string, address: string, eta = "10 mins") => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        "jmd_selected_location",
        JSON.stringify({ label, address, eta })
      );
    }
    router.push("/store");
  };

  return (
    <div
      className="min-h-screen max-w-[480px] mx-auto px-4 py-4 space-y-4"
      style={{
        backgroundColor: "#F6F6FA",
        color: qcColors.text1,
        fontFamily: qcTypography.fontFamily,
      }}
    >
      {/* Header */}
      <header className="flex items-center gap-3">
        <Link
          href="/store"
          aria-label="Back to home"
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white border"
          style={{ borderColor: qcColors.border }}
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-[18px] font-bold">Select your location</h1>
      </header>

      {/* Search Field */}
      <div
        className="h-[46px] px-3.5 bg-white border flex items-center gap-2.5"
        style={{ borderColor: qcColors.border, borderRadius: qcRadii.search }}
      >
        <Search className="w-4 h-4 shrink-0" style={{ color: qcColors.text2 }} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search an area or address"
          className="w-full bg-transparent text-[14px] outline-none"
        />
      </div>

      {/* Two Outlined Action Chips */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => router.push("/store/location/pin")}
          className="flex-1 min-h-[44px] px-3 bg-white border flex items-center justify-center gap-1.5 text-[12px] font-bold"
          style={{
            borderColor: qcColors.primaryBlue,
            color: qcColors.primaryBlue,
            borderRadius: qcRadii.card,
          }}
        >
          <LocateFixed className="w-4 h-4" />
          <span>Use Current Location</span>
        </button>

        <Link
          href="/store/location/pin"
          className="flex-1 min-h-[44px] px-3 bg-white border flex items-center justify-center gap-1.5 text-[12px] font-bold"
          style={{
            borderColor: qcColors.border,
            color: qcColors.text1,
            borderRadius: qcRadii.card,
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Add New Address</span>
        </Link>
      </div>

      {/* SAVED ADDRESSES */}
      <div className="space-y-2 pt-1">
        <p
          className="text-[11px] font-bold uppercase tracking-wider px-1"
          style={{ color: qcColors.text2 }}
        >
          SAVED ADDRESSES
        </p>

        <div
          className="bg-white border overflow-hidden"
          style={{ borderColor: qcColors.border, borderRadius: qcRadii.tile }}
        >
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-gray-100 animate-pulse" />
              ))}
            </div>
          ) : visibleList.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-[14px] font-bold">No saved addresses found</p>
              <p className="text-[12px]" style={{ color: qcColors.text2 }}>
                Tap &quot;Use Current Location&quot; to drop a pin on the map.
              </p>
            </div>
          ) : (
            <div>
              {visibleList.map((addr, idx) => {
                const Icon =
                  addr.type === "WORK"
                    ? Briefcase
                    : addr.type === "HOME"
                      ? Home
                      : Navigation;
                const dist = addr.distanceLabel || `${(idx + 1) * 0.8} km`;
                const fullAddr = `${addr.addressLine}, ${addr.area}, ${addr.city} - ${addr.pincode}`;
                return (
                  <div
                    key={addr.id}
                    className="flex items-start justify-between gap-3 p-3.5 border-b last:border-b-0"
                    style={{ borderColor: qcColors.border }}
                  >
                    <button
                      type="button"
                      onClick={() => selectAddress(addr.type, fullAddr, "10 mins")}
                      className="flex items-start gap-3 text-left flex-1 min-w-0"
                    >
                      <div className="w-11 shrink-0 flex flex-col items-center gap-0.5 pt-0.5">
                        <Icon className="w-4 h-4" style={{ color: qcColors.text1 }} />
                        <span className="text-[10px] font-medium" style={{ color: qcColors.text2 }}>
                          {dist}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-bold truncate">{addr.name}</p>
                        <p
                          className="text-[12px] leading-[16px] line-clamp-2 mt-0.5"
                          style={{ color: qcColors.text2 }}
                        >
                          {fullAddr}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-label={`Options for ${addr.name}`}
                      onClick={() => router.push("/store/checkout")}
                      className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 shrink-0"
                      style={{ color: qcColors.text2 }}
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}

              {filtered.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAll((s) => !s)}
                  className="w-full py-3 text-[13px] font-bold flex items-center justify-center gap-1 border-t"
                  style={{
                    borderColor: qcColors.border,
                    color: qcColors.primaryBlue,
                  }}
                >
                  <span>{showAll ? "Show less" : "View all"}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
