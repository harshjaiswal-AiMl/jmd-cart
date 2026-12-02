"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { jmdColors, jmdTypography } from "@/design-system/tokens";
import { JmdBrandLogo } from "@/components/design-system";

export default function StoreSplashPage() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      try {
        const res = await fetch("/api/store/v1/me", { cache: "no-store" });
        if (res.ok) {
          if (!cancelled) router.replace("/store");
          return;
        }
        if (res.status === 401) {
          const refreshRes = await fetch("/api/store/v1/auth/refresh", {
            method: "POST",
          });
          if (refreshRes.ok) {
            if (!cancelled) router.replace("/store");
            return;
          }
        }
      } catch {
        // Fall through to onboarding / login
      }
      if (!cancelled) {
        const hasSeenOnboarding =
          typeof window !== "undefined" &&
          window.localStorage.getItem("jmd_onboarded") === "1";
        router.replace(hasSeenOnboarding ? "/store/auth/login" : "/store/onboarding");
      }
    }

    const timer = setTimeout(checkSession, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [router]);

  return (
    <main
      className="min-h-screen max-w-[430px] mx-auto flex flex-col items-center justify-center px-6"
      style={{
        backgroundColor: jmdColors.white,
        fontFamily: jmdTypography.fontFamily,
      }}
    >
      <div className="animate-pulse">
        <JmdBrandLogo size="lg" />
      </div>
    </main>
  );
}
