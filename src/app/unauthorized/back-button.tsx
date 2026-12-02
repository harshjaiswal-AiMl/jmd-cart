"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.back()}
      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#dee2e6] bg-white hover:bg-[#eff1f3] text-xs sm:text-sm font-bold text-[#1f2937] transition"
    >
      <ArrowLeft className="w-4 h-4" />
      <span>Go Back</span>
    </button>
  );
}
