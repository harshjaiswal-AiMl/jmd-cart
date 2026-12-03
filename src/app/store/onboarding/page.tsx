"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { jmdColors, jmdTypography } from "@/design-system/tokens";
import { PrimaryButton } from "@/components/design-system";
import { BrandLogo } from "@/components/qcommerce";

const DELIVERY_MINUTES = process.env.NEXT_PUBLIC_DELIVERY_MINUTES || "10";

export default function StoreOnboardingPage() {
  const router = useRouter();

  const handleOrderNow = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("jmd_onboarded", "1");
    }
    router.push("/store/auth/signup");
  };

  return (
    <main
      className="min-h-screen max-w-[430px] mx-auto flex flex-col justify-between px-6 py-8"
      style={{
        backgroundColor: jmdColors.white,
        color: jmdColors.textPrimary,
        fontFamily: jmdTypography.fontFamily,
      }}
    >
      {/* Top centered logo */}
      <div className="flex justify-center pt-2">
        <BrandLogo variant="full" size="md" />
      </div>

      {/* Centre hero grocery bag */}
      <div className="flex-1 flex flex-col items-center justify-center py-4">
        <div className="w-[290px] h-[290px] flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/onboarding-bag.png"
            alt="Fresh groceries paper bag"
            width={290}
            height={290}
            loading="eager"
            className="w-[290px] h-[290px] object-contain"
          />
        </div>
      </div>

      {/* Bottom headline + subtext + CTA */}
      <div className="space-y-4 pb-2 text-center">
        <h1
          className="mx-auto max-w-[320px]"
          style={jmdTypography.onboardingHeadline}
        >
          FMCG PRODUCTS DELIVERED IN MINUTES
        </h1>

        <p
          className="text-[14px] leading-[20px] max-w-[310px] mx-auto"
          style={{ color: jmdColors.textSecondary }}
        >
          Get quality FMCG products and daily essentials delivered to your door in just{" "}
          {DELIVERY_MINUTES} minutes!
        </p>

        <div className="pt-2 space-y-3">
          <PrimaryButton
            label="Order Now"
            onClick={handleOrderNow}
            trailingIcon={<ArrowRight className="w-4 h-4" />}
          />

          <p className="text-[12px]" style={{ color: jmdColors.textSecondary }}>
            Already have an account?{" "}
            <Link
              href="/store/auth/login"
              className="font-bold underline"
              style={{ color: jmdColors.primaryBlack }}
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
