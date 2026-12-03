"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Search, Clock, TrendingUp, X } from "lucide-react";
import { qcColors, qcRadii, qcTypography } from "@/design-system/video-tokens";
import { QcProductCard, BottomStack, ProductRailSkeleton } from "@/components/qcommerce";
import { addToCartAction } from "@/app/store/cart/actions";
import type { StoreProductItem } from "@/modules/store/store.service";

const TRENDING_TAGS = [
  "Aashirvaad",
  "Mustard Oil",
  "Bikaji",
  "Basmati Rice",
  "MDH Masala",
  "Biscuits",
  "Tea",
  "Atta",
];

function SearchPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQ);
  const [recent, setRecent] = useState<string[]>([]);
  const [products, setProducts] = useState<StoreProductItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [cartQty, setCartQty] = useState<Record<string, number>>({});

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = JSON.parse(window.localStorage.getItem("jmd_recent_searches") || "[]");
        if (Array.isArray(saved)) setRecent(saved);
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    const q = query.trim();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (q) qs.set("q", q);
        if (inStockOnly) qs.set("inStockOnly", "true");
        qs.set("limit", "30");
        const res = await fetch(`/api/store/v1/products?${qs.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setProducts(data.items || []);
        }
        if (q && typeof window !== "undefined") {
          setRecent((prev) => {
            const next = [q, ...prev.filter((x) => x !== q)].slice(0, 6);
            window.localStorage.setItem("jmd_recent_searches", JSON.stringify(next));
            return next;
          });
        }
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, inStockOnly]);

  const handleAdd = async (id: string) => {
    setCartQty((p) => ({ ...p, [id]: (p[id] || 0) + 1 }));
    const res = await addToCartAction(id, 1);
    if (!res.success) {
      router.push("/store/auth/login");
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-white pb-28"
      style={{ fontFamily: qcTypography.fontFamily, color: qcColors.text1 }}
    >
      <header
        className="sticky top-0 z-20 px-4 py-3 bg-white border-b flex items-center gap-2.5"
        style={{ borderColor: qcColors.border }}
      >
        <Link
          href="/store"
          aria-label="Back to home"
          className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center"
          style={{ backgroundColor: qcColors.imageBg }}
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div
          className="flex-1 h-11 px-3.5 border flex items-center gap-2"
          style={{ borderColor: qcColors.border, borderRadius: qcRadii.search }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: qcColors.primaryBlue }} />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for groceries, atta, snacks..."
            className="w-full bg-transparent text-[14px] outline-none"
          />
          {query && (
            <button type="button" aria-label="Clear" onClick={() => setQuery("")}>
              <X className="w-4 h-4" style={{ color: qcColors.text2 }} />
            </button>
          )}
        </div>
      </header>

      <main className="px-4 pt-4 space-y-5">
        {/* Filter Bar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setInStockOnly((v) => !v)}
            className="px-3 py-1.5 text-[12px] font-bold border"
            style={{
              borderRadius: qcRadii.chip,
              borderColor: inStockOnly ? qcColors.primaryBlue : qcColors.border,
              backgroundColor: inStockOnly ? qcColors.primaryBlueSoft : "#FFFFFF",
              color: inStockOnly ? qcColors.primaryBlue : qcColors.text1,
            }}
          >
            In Stock Only
          </button>
        </div>

        {/* Recent & Trending when query is empty */}
        {!query.trim() && (
          <div className="space-y-4">
            {recent.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-[13px] font-bold flex items-center gap-1.5" style={{ color: qcColors.text2 }}>
                  <Clock className="w-3.5 h-3.5" /> Recent Searches
                </h2>
                <div className="flex flex-wrap gap-2">
                  {recent.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setQuery(r)}
                      className="px-3 py-1.5 text-[12px] font-semibold"
                      style={{ backgroundColor: qcColors.chipBg, borderRadius: qcRadii.chip }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-2">
              <h2 className="text-[13px] font-bold flex items-center gap-1.5" style={{ color: qcColors.text2 }}>
                <TrendingUp className="w-3.5 h-3.5" /> Trending Near You
              </h2>
              <div className="flex flex-wrap gap-2">
                {TRENDING_TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setQuery(t)}
                    className="px-3 py-1.5 text-[12px] font-semibold border"
                    style={{ borderColor: qcColors.border, borderRadius: qcRadii.chip }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <ProductRailSkeleton count={3} />
        ) : products.length === 0 ? (
          <div
            className="p-8 text-center space-y-2"
            style={{ backgroundColor: qcColors.imageBg, borderRadius: qcRadii.tile }}
          >
            <p className="text-[15px] font-bold">No matching products</p>
            <p className="text-[12px]" style={{ color: qcColors.text2 }}>
              Try another keyword or browse all categories.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
            {products.map((p) => (
              <QcProductCard
                key={p.id}
                id={p.id}
                name={p.name}
                imageUrl={p.imageUrl}
                weightLabel={p.weight?.trim() || p.packLabel || "1 unit"}
                pricePaise={p.unitPricePaise ?? p.mrpPaise}
                mrpPaise={p.mrpPaise}
                cartQty={cartQty[p.id] || 0}
                isAvailable={p.isAvailable}
                onAdd={() => handleAdd(p.id)}
              />
            ))}
          </div>
        )}
      </main>

      <BottomStack />
    </div>
  );
}

export default function StoreSearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SearchPageInner />
    </Suspense>
  );
}
