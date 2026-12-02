"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";
import { PrimaryButton, QuantityStepper } from "@/components/design-system";
import { ProductImage } from "@/components/common/ProductImage";
import { CartSummary } from "@/modules/cart/cart.service";
import { DeliveryZone } from "@/modules/delivery/delivery.types";
import {
  updateCartQtyAction,
  removeFromCartAction,
  clearCartAction,
} from "./actions";

interface CartViewClientProps {
  cart: CartSummary;
  deliveryZones: DeliveryZone[];
  categories?: Array<{ id: string; name: string }>;
  isLoggedIn?: boolean;
  userName?: string;
  userPhone?: string;
}

function formatINR(paise: number): string {
  const rupees = paise / 100;
  return `₹${rupees.toFixed(paise % 100 === 0 ? 0 : 2)}`;
}

export function CartViewClient({
  cart: initialCart,
  isLoggedIn,
  userName = "",
}: CartViewClientProps) {
  const loggedIn = isLoggedIn ?? Boolean(userName);
  const router = useRouter();
  const [cart, setCart] = useState<CartSummary>(initialCart);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleQtyChange = async (productId: string, nextQty: number) => {
    setBusyId(productId);
    setError(null);
    const res =
      nextQty <= 0
        ? await removeFromCartAction(productId)
        : await updateCartQtyAction(productId, nextQty);

    if (!res.success) {
      setError(res.error || "Could not update item");
      setBusyId(null);
      return;
    }

    // Optimistic local recalc + router refresh
    setCart((prev) => {
      const nextLines =
        nextQty <= 0
          ? prev.lines.filter((l) => l.productId !== productId)
          : prev.lines.map((l) =>
              l.productId === productId
                ? {
                    ...l,
                    qty: nextQty,
                    pricing: {
                      ...l.pricing,
                      lineTotalPaise: l.pricing.unitPricePaise * nextQty,
                    },
                  }
                : l
            );
      const totalPaise = nextLines.reduce((acc, l) => acc + l.pricing.lineTotalPaise, 0);
      const totalPieces = nextLines.reduce((acc, l) => acc + l.qty, 0);
      return {
        ...prev,
        lines: nextLines,
        itemsCount: nextLines.length,
        totalPieces,
        totalPaise,
      };
    });
    setBusyId(null);
    router.refresh();
  };

  const handleClear = async () => {
    setBusyId("ALL");
    const res = await clearCartAction();
    if (res.success) {
      setCart((p) => ({
        ...p,
        lines: [],
        itemsCount: 0,
        totalPieces: 0,
        totalPaise: 0,
      }));
      router.refresh();
    } else {
      setError(res.error || "Failed to clear cart");
    }
    setBusyId(null);
  };

  return (
    <div
      className="min-h-screen max-w-[430px] mx-auto flex flex-col justify-between pb-6"
      style={{
        backgroundColor: jmdColors.white,
        color: jmdColors.textPrimary,
        fontFamily: jmdTypography.fontFamily,
      }}
    >
      <div>
        <header className="px-4 pt-4 pb-3 flex items-center justify-between">
          <Link
            href="/store"
            aria-label="Back to store"
            className="w-11 h-11 flex items-center justify-center rounded-full"
            style={{ backgroundColor: jmdColors.surfaceGrey }}
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-[18px] font-bold">My Bag</h1>
          {cart.lines.length > 0 ? (
            <button
              type="button"
              aria-label="Clear bag"
              onClick={handleClear}
              disabled={busyId === "ALL"}
              className="w-11 h-11 flex items-center justify-center rounded-full"
              style={{ backgroundColor: jmdColors.surfaceGrey, color: jmdColors.dangerRed }}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          ) : (
            <div className="w-11" />
          )}
        </header>

        <main className="px-4 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 text-[13px] font-semibold"
              style={{
                backgroundColor: jmdColors.dangerBg,
                color: jmdColors.dangerRed,
                borderRadius: jmdRadii.sm,
              }}
            >
              {error}
            </div>
          )}

          {cart.lines.length === 0 ? (
            <div
              className="mt-8 p-8 text-center space-y-4"
              style={{
                backgroundColor: jmdColors.surfaceGrey,
                borderRadius: jmdRadii.xl,
              }}
            >
              <div
                className="w-14 h-14 mx-auto flex items-center justify-center rounded-2xl"
                style={{ backgroundColor: jmdColors.white }}
              >
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-[17px] font-extrabold">Your bag is empty</p>
                <p className="text-[13px]" style={{ color: jmdColors.textSecondary }}>
                  {loggedIn
                    ? "Add fresh groceries and essentials to get started."
                    : "Sign in with Email OTP or browse products to fill your bag."}
                </p>
              </div>
              <PrimaryButton
                label="Browse Groceries"
                onClick={() => router.push("/store")}
              />
            </div>
          ) : (
            <div className="space-y-3">
              {cart.lines.map((line) => (
                <div
                  key={line.id}
                  className="p-3 flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: jmdColors.surfaceGrey,
                    borderRadius: jmdRadii.lg,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-16 h-16 shrink-0 p-1.5 flex items-center justify-center"
                      style={{
                        backgroundColor: jmdColors.white,
                        borderRadius: jmdRadii.sm,
                      }}
                    >
                      <ProductImage
                        src={line.imageUrl ?? null}
                        alt={line.productName}
                        className="max-h-12 w-auto object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/store/products/${line.productId}`}
                        className="text-[14px] font-bold line-clamp-1 hover:underline"
                      >
                        {line.productName}
                      </Link>
                      <p className="text-[12px]" style={{ color: jmdColors.textSecondary }}>
                        {formatINR(line.pricing.unitPricePaise)} / {line.weight || line.packLabel || "pc"}
                      </p>
                      <p className="text-[14px] font-extrabold mt-0.5">
                        {formatINR(line.pricing.lineTotalPaise)}
                      </p>
                    </div>
                  </div>

                  <QuantityStepper
                    value={line.qty}
                    min={0}
                    disabled={busyId === line.productId}
                    onChange={(next) => handleQtyChange(line.productId, next)}
                  />
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {cart.lines.length > 0 && (
        <footer className="px-4 pt-5 space-y-3">
          <div
            className="p-4 space-y-2 text-[13px]"
            style={{
              backgroundColor: jmdColors.surfaceGrey,
              borderRadius: jmdRadii.lg,
            }}
          >
            <div className="flex justify-between">
              <span style={{ color: jmdColors.textSecondary }}>
                Items ({cart.totalPieces})
              </span>
              <span className="font-bold">{formatINR(cart.totalPaise)}</span>
            </div>
            <div className="flex justify-between text-[15px] font-extrabold pt-2 border-t" style={{ borderColor: jmdColors.borderSubtle }}>
              <span>Estimated Total</span>
              <span>{formatINR(cart.totalPaise)}</span>
            </div>
          </div>

          <PrimaryButton
            label={`Checkout · ${formatINR(cart.totalPaise)}`}
            trailingIcon={<ArrowRight className="w-4 h-4" />}
            onClick={() =>
              router.push(loggedIn ? "/store/checkout" : "/store/auth/login")
            }
          />
        </footer>
      )}
    </div>
  );
}
