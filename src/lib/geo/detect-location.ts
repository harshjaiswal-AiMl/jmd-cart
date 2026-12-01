"use client";

export interface DetectedLocation {
  display: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  lat?: number;
  lng?: number;
  source?: string;
}

export function formatLocationDisplay(area: string, city: string, pincode?: string): string {
  const locLabel = [area, city].filter(Boolean).join(", ") || city;
  return pincode ? `${locLabel} (${pincode})` : locLabel;
}

export function saveDetectedLocation(details: DetectedLocation): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      "jmd_delivery_location",
      JSON.stringify({
        display: details.display,
        area: details.area,
        city: details.city,
        state: details.state,
        pincode: details.pincode,
        lat: details.lat,
        lng: details.lng,
        source: details.source || "user",
        isUserSelected: true,
        updatedAt: Date.now(),
      })
    );
    window.dispatchEvent(
      new CustomEvent("jmd_location_updated", {
        detail: details,
      })
    );
  } catch (err) {
    console.warn("[geo] Failed to persist location in localStorage:", err);
  }
}

export async function resolveLocationViaIpCascade(): Promise<DetectedLocation | null> {
  // 1. Server API route (queries ip-api -> ipapi.co -> freeipapi)
  try {
    const res = await fetch("/api/store/geo/reverse?mode=ip");
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.city && data.source !== "fallback") {
        const area = data.area || data.city;
        return {
          display: formatLocationDisplay(area, data.city, data.pincode),
          area,
          city: data.city,
          state: data.state || "",
          pincode: data.pincode || "",
          lat: data.lat,
          lng: data.lng,
          source: data.source || "server-ip",
        };
      }
    }
  } catch (err) {
    console.warn("[geo] Server IP location lookup failed:", err);
  }

  // 2. Direct client-side BigDataCloud (bypasses server LAN/private IP)
  try {
    const bdcRes = await fetch("https://api.bigdatacloud.net/data/reverse-geocode-client");
    if (bdcRes.ok) {
      const d = await bdcRes.json();
      const city = d.city || d.locality || d.principalSubdivision;
      if (city) {
        const area = d.locality || city;
        return {
          display: formatLocationDisplay(area, city, d.postcode),
          area,
          city,
          state: d.principalSubdivision || "",
          pincode: d.postcode || "",
          lat: d.latitude,
          lng: d.longitude,
          source: "client-bdc",
        };
      }
    }
  } catch (err) {
    console.warn("[geo] Client BigDataCloud lookup failed:", err);
  }

  // 3. Direct client-side ipapi.co
  try {
    const ipRes = await fetch("https://ipapi.co/json/");
    if (ipRes.ok) {
      const d = await ipRes.json();
      if (d.city) {
        return {
          display: formatLocationDisplay(d.city, d.city, d.postal),
          area: d.city,
          city: d.city,
          state: d.region || "",
          pincode: d.postal || "",
          lat: d.latitude,
          lng: d.longitude,
          source: "client-ipapi",
        };
      }
    }
  } catch (err) {
    console.warn("[geo] Client ipapi.co lookup failed:", err);
  }

  return null;
}

export async function detectDeviceLocation(): Promise<{
  location: DetectedLocation | null;
  error?: string;
}> {
  if (typeof window === "undefined" || !navigator.geolocation) {
    const fallback = await resolveLocationViaIpCascade();
    return fallback
      ? { location: fallback }
      : { location: null, error: "Location access unavailable." };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const res = await fetch(`/api/store/geo/reverse?lat=${lat}&lng=${lng}`);
          if (res.ok) {
            const data = await res.json();
            if (data.success && (data.city || data.area)) {
              const area = data.area || data.city;
              const city = data.city || data.area;
              resolve({
                location: {
                  display: formatLocationDisplay(area, city, data.pincode),
                  area,
                  city,
                  state: data.state || "",
                  pincode: data.pincode || "",
                  lat,
                  lng,
                  source: data.source || "gps",
                },
              });
              return;
            }
          }
        } catch (err) {
          console.warn("[geo] GPS reverse-geocode failed, falling back to IP:", err);
        }

        const fallback = await resolveLocationViaIpCascade();
        resolve(
          fallback
            ? { location: fallback }
            : { location: null, error: "Could not acquire location. Please enter your address." }
        );
      },
      async (geoErr) => {
        console.warn("[geo] Browser geolocation failed:", geoErr?.message || geoErr);
        const fallback = await resolveLocationViaIpCascade();
        resolve(
          fallback
            ? { location: fallback }
            : {
                location: null,
                error: "Please enable device location permissions in your browser.",
              }
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
    );
  });
}
