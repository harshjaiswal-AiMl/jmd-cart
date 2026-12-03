"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search } from "lucide-react";
import { qcColors, qcRadii, qcTypography } from "@/design-system/video-tokens";
import { QcProductCard, BottomStack, ProductRailSkeleton } from "@/components/qcommerce";
import { addToCartAction } from "@/app/store/cart/actions";
import type { StoreProductItem } from "@/modules/store/store.service";

interface CategoryDto {
  id: string;
  name: string;
  productCount?: number;
}

export default function CategoriesExplorerPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [products, setProducts] = useState<StoreProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartQty, setCartQty] = useState<Record<string, number>>({});

  useEffect(() => {
    fetch("/api/store/v1/categories")
      .then((r) => r.json())
      .then((d) => {
        const cats: CategoryDto[] = d.categories || d.items || [];
        setCategories(cats);
        if (cats[0]?.id) setSelectedId(cats[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ limit: "30" });
    if (selectedId) qs.set("categoryId", selectedId);
    fetch(`/api/store/v1/products?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedId]);

  const handleAdd = async (id: string) => {
    setCartQty((p) => ({ ...p, [id]: (p[id] || 0) + 1 }));
    const res = await addToCartAction(id, 1);
    if (!res.success) router.push("/store/auth/login");
  };

  return (
    <div
      className="min-h-screen w-full bg-white flex flex-col pb-28"
      style={{ fontFamily: qcTypography.fontFamily, color: qcColors.text1 }}
    >
      <header
        className="sticky top-0 z-20 px-4 py-3 bg-white border-b flex items-center justify-between"
        style={{ borderColor: qcColors.border }}
      >
        <div className="flex items-center gap-2.5">
          <Link
            href="/store"
            aria-label="Back to home"
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ backgroundColor: qcColors.imageBg }}
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-[18px] font-bold">All Categories</h1>
        </div>
        <Link
          href="/store/search"
          aria-label="Search"
          className="w-10 h-10 rounded-full flex items-center justify-center"
          style={{ backgroundColor: qcColors.imageBg }}
        >
          <Search className="w-4 h-4" />
        </Link>
      </header>

      {/* Two-pane layout */}
      <div className="flex flex-1 min-h-0">
        {/* Left Vertical Category Rail */}
        <aside
          className="w-[96px] shrink-0 border-r overflow-y-auto py-2 space-y-1"
          style={{ borderColor: qcColors.border, backgroundColor: "#FAFAFC" }}
        >
          {categories.map((cat) => {
            const active = selectedId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedId(cat.id)}
                className="w-full px-2 py-2.5 flex flex-col items-center gap-1 text-center relative"
                style={{
                  backgroundColor: active ? "#FFFFFF" : "transparent",
                }}
              >
                {active && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full"
                    style={{ backgroundColor: qcColors.primaryBlue }}
                  />
                )}
                <div
                  className="w-11 h-11 flex items-center justify-center text-[20px]"
                  style={{
                    backgroundColor: active ? qcColors.tileBg : qcColors.imageBg,
                    borderRadius: qcRadii.card,
                  }}
                >
                  🛒
                </div>
                <span
                  className={`text-[10px] leading-[12px] line-clamp-2 ${
                    active ? "font-extrabold" : "font-medium"
                  }`}
                  style={{ color: active ? qcColors.primaryBlue : qcColors.text2 }}
                >
                  {cat.name}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Right Product Grid */}
        <main className="flex-1 p-2.5 overflow-y-auto">
          {loading ? (
            <ProductRailSkeleton count={3} />
          ) : products.length === 0 ? (
            <div className="p-6 text-center text-[13px]" style={{ color: qcColors.text2 }}>
              No items in this category yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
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
      </div>

      <BottomStack />
    </div>
  );
}
