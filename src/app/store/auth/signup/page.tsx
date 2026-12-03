"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";
import { PrimaryButton } from "@/components/design-system";
import { BrandLogo } from "@/components/qcommerce";

export default function StoreSignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{
    name?: string;
    mobile?: string;
    email?: string;
    form?: string;
  }>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const nextErrors: typeof errors = {};
    if (name.trim().length < 2) {
      nextErrors.name = "Please enter your full name.";
    }
    const digits = mobile.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      nextErrors.mobile = "Enter a valid 10-digit Indian mobile number.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim().toLowerCase())) {
      nextErrors.email = "Enter a valid email address.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const digits = mobile.replace(/\D/g, "");
      const res = await fetch("/api/store/v1/auth/signup/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          mobile: `+91${digits}`,
          email: normalizedEmail,
          deviceId:
            typeof window !== "undefined"
              ? window.localStorage.getItem("jmd_device_id") || undefined
              : undefined,
        }),
      });
      const data = await res.json();

      if (res.status === 409 && data.redirectToLogin) {
        router.push(
          `/store/auth/login?email=${encodeURIComponent(data.email || normalizedEmail)}&notice=exists`
        );
        return;
      }

      if (!res.ok) {
        setErrors({ form: data.error || "Could not send verification code." });
        return;
      }

      const params = new URLSearchParams({
        purpose: "signup",
        email: normalizedEmail,
        masked: data.maskedEmail || normalizedEmail,
      });
      router.push(`/store/auth/verify?${params.toString()}`);
    } catch {
      setErrors({ form: "Network error. Please check your connection and try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className="min-h-screen max-w-[430px] mx-auto flex flex-col justify-between px-5 py-6"
      style={{
        backgroundColor: jmdColors.white,
        color: jmdColors.textPrimary,
        fontFamily: jmdTypography.fontFamily,
      }}
    >
      <div>
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/store/onboarding"
            aria-label="Back to onboarding"
            className="w-11 h-11 flex items-center justify-center rounded-full"
            style={{ backgroundColor: jmdColors.surfaceGrey }}
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <BrandLogo variant="full" size="sm" />
          <div className="w-11" />
        </div>

        <h1 className="text-[26px] leading-[32px] font-extrabold tracking-tight">
          Create your account
        </h1>
        <p className="text-[14px] mt-1.5" style={{ color: jmdColors.textSecondary }}>
          Enter your details to get a 4-digit verification code on your email.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {errors.form && (
            <div
              role="alert"
              className="p-3.5 text-[13px] font-semibold"
              style={{
                backgroundColor: jmdColors.dangerBg,
                color: jmdColors.dangerRed,
                borderRadius: jmdRadii.sm,
              }}
            >
              {errors.form}
            </div>
          )}

          <div>
            <label htmlFor="signup-name" className="block text-[13px] font-bold mb-1.5">
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Rahul Kumar"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
              }}
              className="w-full min-h-[48px] px-4 text-[15px] font-medium outline-none"
              style={{
                backgroundColor: jmdColors.surfaceGrey,
                borderRadius: jmdRadii.md,
                border: errors.name ? `1.5px solid ${jmdColors.dangerRed}` : "1.5px solid transparent",
              }}
            />
            {errors.name && (
              <p className="text-[12px] font-semibold mt-1" style={{ color: jmdColors.dangerRed }}>
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="signup-mobile" className="block text-[13px] font-bold mb-1.5">
              Mobile Number
            </label>
            <div
              className="w-full min-h-[48px] px-4 flex items-center gap-2"
              style={{
                backgroundColor: jmdColors.surfaceGrey,
                borderRadius: jmdRadii.md,
                border: errors.mobile ? `1.5px solid ${jmdColors.dangerRed}` : "1.5px solid transparent",
              }}
            >
              <span className="text-[15px] font-bold" style={{ color: jmdColors.textPrimary }}>
                +91
              </span>
              <input
                id="signup-mobile"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                autoComplete="tel-national"
                placeholder="9876543210"
                value={mobile}
                onChange={(e) => {
                  setMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                  if (errors.mobile) setErrors((p) => ({ ...p, mobile: undefined }));
                }}
                className="w-full bg-transparent text-[15px] font-medium outline-none"
              />
            </div>
            {errors.mobile && (
              <p className="text-[12px] font-semibold mt-1" style={{ color: jmdColors.dangerRed }}>
                {errors.mobile}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-[13px] font-bold mb-1.5">
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
              }}
              className="w-full min-h-[48px] px-4 text-[15px] font-medium outline-none"
              style={{
                backgroundColor: jmdColors.surfaceGrey,
                borderRadius: jmdRadii.md,
                border: errors.email ? `1.5px solid ${jmdColors.dangerRed}` : "1.5px solid transparent",
              }}
            />
            {errors.email && (
              <p className="text-[12px] font-semibold mt-1" style={{ color: jmdColors.dangerRed }}>
                {errors.email}
              </p>
            )}
          </div>

          <div className="pt-2">
            <PrimaryButton
              type="submit"
              label="Continue"
              loading={loading}
              trailingIcon={<ArrowRight className="w-4 h-4" />}
            />
          </div>
        </form>

        <p className="text-center text-[13px] mt-5" style={{ color: jmdColors.textSecondary }}>
          Already have an account?{" "}
          <Link href="/store/auth/login" className="font-bold underline" style={{ color: jmdColors.primaryBlack }}>
            Sign in with OTP
          </Link>
        </p>
      </div>

      <p className="text-center text-[11px] leading-[16px] pt-6" style={{ color: jmdColors.textMuted }}>
        By continuing, you agree to jmdcart&apos;s{" "}
        <Link href="/terms" className="underline">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>
    </main>
  );
}
