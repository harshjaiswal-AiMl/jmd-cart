"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Menu,
  Navigation,
  ChevronDown,
  Clock,
  ShoppingBag,
  X,
  User,
  Package,
  Heart,
  ListChecks,
  LogOut,
  MapPin,
  Store,
} from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";
import {
  SegmentedToggle,
  FulfillmentMode,
  SearchBar,
  BannerCarousel,
  BannerSlide,
  CategoryChip,
  ProductCard,
  JmdBrandLogo,
  PrimaryButton,
} from "@/components/design-system";
import type { StoreProductItem } from "@/modules/store/store.service";
import type { SavedAddressDto } from "@/modules/address/address.types";
import type { DeliveryZone } from "@/modules/delivery/delivery.types";
import {
  addToCartAction,
  updateCartQtyAction,
  removeFromCartAction,
} from "@/app/store/cart/actions";

interface StoreBannerDto {
  id: string;
  title?: string | null;
  imageUrl?: string | null;
  linkUrl?: string | null;
}

interface CatalogueClientProps {
  user: { id: string; name: string; email: string | null; phone: string } | null;
  initialProducts: StoreProductItem[];
  totalProducts: number;
  categories: Array<{ id: string; name: string; productCount?: number }>;
  banners: StoreBannerDto[];
  savedAddresses: SavedAddressDto[];
  deliveryZones: DeliveryZone[];
  pickupLocations: Array<{ id: string; name: string }>;
  initialSearch: string;
  initialCategoryId: string;
  initialCartQuantities: Record<string, number>;
  initialCartTotalPieces: number;
}

function getCategoryEmoji(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("veg")) return "🍅";
  if (n.includes("fruit")) return "🥑";
  if (n.includes("dairy") || n.includes("milk") || n.includes("paneer")) return "🧀";
  if (n.includes("spice") || n.includes("masala")) return "🌶️";
  if (n.includes("oil") || n.includes("ghee")) return "🫙";
  if (n.includes("rice") || n.includes("atta") || n.includes("flour") || n.includes("dal")) return "🌾";
  if (n.includes("snack") || n.includes("biscuit") || n.includes("namkeen")) return "🥨";
  if (n.includes("bev") || n.includes("tea") || n.includes("coffee") || n.includes("drink")) return "☕";
  return "🛒";
}

function formatUnitLabel(p: StoreProductItem): string {
  if (p.weight && p.weight.trim()) {
    return p.weight.trim();
  }
  return p.packLabel || "pc";
}

export function CatalogueClient({
  user,
  initialProducts,
  totalProducts,
  categories,
  banners,
  savedAddresses,
  deliveryZones,
  pickupLocations,
  initialSearch,
  initialCategoryId,
  initialCartQuantities,
  initialCartTotalPieces,
}: CatalogueClientProps) {
  const router = useRouter();
  const [mode, setMode] = useState<FulfillmentMode>("delivery");
  const [search, setSearch] = useState(initialSearch);
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [products, setProducts] = useState<StoreProductItem[]>(initialProducts);
  const [total, setTotal] = useState(totalProducts);
  const [loadingGrid, setLoadingGrid] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [cartQty, setCartQty] = useState<Record<string, number>>(initialCartQuantities);
  const [cartTotalPieces, setCartTotalPieces] = useState(initialCartTotalPieces);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const defaultAddr = savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null;
  const [selectedAddressId, setSelectedAddressId] = useState<string>(defaultAddr?.id || "");
  const [selectedPickupId, setSelectedPickupId] = useState<string>(pickupLocations[0]?.id || "");

  const selectedAddress =
    savedAddresses.find((a) => a.id === selectedAddressId) || defaultAddr;
  const selectedPickup =
    pickupLocations.find((l) => l.id === selectedPickupId) || pickupLocations[0] || null;

  // Real ETA from delivery zone or pickup store
  const activeZone = deliveryZones[0];
  const etaLabel =
    mode === "pickup"
      ? "Ready in 10 min"
      : activeZone
        ? `in ${process.env.NEXT_PUBLIC_DELIVERY_MINUTES || "12"} min`
        : "ETA unavailable";

  const locationLabel =
    mode === "pickup"
      ? selectedPickup?.name || "Select pickup store"
      : selectedAddress
        ? `${selectedAddress.addressLine}, ${selectedAddress.area}`
        : activeZone
          ? `${activeZone.name} (Delivery)`
          : "Select delivery address";

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedMode = window.localStorage.getItem("jmd_fulfillment_mode");
    if (savedMode === "pickup" || savedMode === "delivery") {
      setMode(savedMode);
    }
  }, []);

  const handleModeChange = (next: FulfillmentMode) => {
    setMode(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("jmd_fulfillment_mode", next);
    }
  };

  const fetchProducts = async (opts: {
    q: string;
    catId: string;
    offset: number;
    append: boolean;
  }) => {
    if (opts.append) setLoadingMore(true);
    else setLoadingGrid(true);

    try {
      const qs = new URLSearchParams();
      if (opts.q.trim()) qs.set("q", opts.q.trim());
      if (opts.catId) qs.set("categoryId", opts.catId);
      qs.set("limit", "24");
      qs.set("offset", String(opts.offset));

      const res = await fetch(`/api/store/v1/products?${qs.toString()}`);
      if (!res.ok) throw new Error("Failed to load products");
      const data = await res.json();
      const nextList: StoreProductItem[] = data.items || data.products || [];
      setTotal(typeof data.total === "number" ? data.total : nextList.length);
      setProducts((prev) => (opts.append ? [...prev, ...nextList] : nextList));
    } catch {
      setToast("Could not refresh products. Check connection.");
    } finally {
      setLoadingGrid(false);
      setLoadingMore(false);
    }
  };

  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleSearchChange = (val: string) => {
    setSearch(val);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      fetchProducts({ q: val, catId: categoryId, offset: 0, append: false });
    }, 300);
  };

  const handleCategoryClick = (nextCatId: string) => {
    const resolved = categoryId === nextCatId ? "" : nextCatId;
    setCategoryId(resolved);
    fetchProducts({ q: search, catId: resolved, offset: 0, append: false });
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleAdd = async (productId: string) => {
    if (!user) {
      router.push("/store/auth/login");
      return;
    }
    const prevQty = cartQty[productId] || 0;
    setCartQty((p) => ({ ...p, [productId]: prevQty + 1 }));
    setCartTotalPieces((c) => c + 1);
    const res = await addToCartAction(productId, 1);
    if (!res.success) {
      setCartQty((p) => ({ ...p, [productId]: prevQty }));
      setCartTotalPieces((c) => Math.max(0, c - 1));
      showToast(res.error || "Could not add item");
    }
  };

  const handleQtyChange = async (productId: string, nextQty: number) => {
    if (!user) {
      router.push("/store/auth/login");
      return;
    }
    const prevQty = cartQty[productId] || 0;
    const delta = nextQty - prevQty;
    setCartQty((p) => ({ ...p, [productId]: Math.max(0, nextQty) }));
    setCartTotalPieces((c) => Math.max(0, c + delta));

    const res =
      nextQty <= 0
        ? await removeFromCartAction(productId)
        : await updateCartQtyAction(productId, nextQty);
    if (!res.success) {
      setCartQty((p) => ({ ...p, [productId]: prevQty }));
      setCartTotalPieces((c) => Math.max(0, c - delta));
      showToast(res.error || "Failed to update cart");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/store/v1/auth/logout", { method: "POST" });
    setDrawerOpen(false);
    router.push("/store/auth/login");
    router.refresh();
  };

  const bannerSlides: BannerSlide[] = banners.map((b) => ({
    id: b.id,
    title: b.title || "10 Minute Delivery",
    subtitle: "Get fresh groceries from jmdcart near you",
    ctaLabel: "Order Now",
    imageUrl: b.imageUrl || null,
    linkUrl: b.linkUrl || null,
  }));

  return (
    <div
      className="min-h-screen max-w-[430px] mx-auto flex flex-col pb-8"
      style={{
        backgroundColor: jmdColors.white,
        color: jmdColors.textPrimary,
        fontFamily: jmdTypography.fontFamily,
      }}
    >
      {/* Black Top Header Area (matches ref-2) */}
      <header
        className="sticky top-0 z-30 px-4 pt-3 pb-4 space-y-3"
        style={{ backgroundColor: jmdColors.primaryBlack, color: jmdColors.white }}
      >
        {/* Top bar: Hamburger | Delivery/Pickup Toggle | Bag */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
            className="w-11 h-11 -ml-2 flex items-center justify-center rounded-full hover:bg-white/10"
          >
            <Menu className="w-5 h-5 text-white" />
          </button>

          <SegmentedToggle value={mode} onChange={handleModeChange} />

          <Link
            href="/store/cart"
            aria-label="Shopping bag"
            className="relative w-11 h-11 -mr-1 flex items-center justify-center rounded-full hover:bg-white/10"
          >
            <ShoppingBag className="w-5 h-5 text-white" />
            {cartTotalPieces > 0 && (
              <span
                className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center"
                style={{
                  backgroundColor: jmdColors.discountBadgeBg,
                  color: jmdColors.primaryBlack,
                }}
              >
                {cartTotalPieces}
              </span>
            )}
          </Link>
        </div>

        {/* Location + ETA row */}
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="w-full flex items-start justify-between gap-2 text-left py-1"
        >
          <div className="flex items-start gap-2 min-w-0">
            <Navigation className="w-4 h-4 mt-0.5 shrink-0 text-white" />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-[13px] font-bold text-white truncate">
                  {locationLabel}
                </span>
                <ChevronDown className="w-4 h-4 shrink-0 text-white/80" />
              </div>
              <div className="flex items-center gap-1 text-[11px] text-white/75 mt-0.5">
                <Clock className="w-3 h-3" />
                <span>{etaLabel}</span>
              </div>
            </div>
          </div>
        </button>

        {/* White SearchBar */}
        <SearchBar
          value={search}
          onChange={handleSearchChange}
          onSubmit={() => fetchProducts({ q: search, catId: categoryId, offset: 0, append: false })}
          placeholder="Search products..."
        />
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-4 space-y-5">
        {/* Banner Carousel (only if real banners exist in DB) */}
        {bannerSlides.length > 0 && (
          <BannerCarousel
            slides={bannerSlides}
            onSlideAction={(s) => {
              if (s.linkUrl) router.push(s.linkUrl);
            }}
          />
        )}

        {/* Horizontal Category Chips */}
        <section aria-label="Categories" className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 no-scrollbar">
          <CategoryChip
            label="All"
            icon="✨"
            selected={categoryId === ""}
            onClick={() => handleCategoryClick("")}
          />
          {categories.map((c) => (
            <CategoryChip
              key={c.id}
              label={c.name}
              icon={getCategoryEmoji(c.name)}
              selected={categoryId === c.id}
              onClick={() => handleCategoryClick(c.id)}
            />
          ))}
        </section>

        {/* 2-Column Product Grid */}
        {loadingGrid ? (
          <div className="grid grid-cols-2 gap-3" aria-label="Loading products">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[200px] animate-pulse"
                style={{
                  backgroundColor: jmdColors.surfaceGrey,
                  borderRadius: jmdRadii.lg,
                }}
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div
            className="p-8 text-center space-y-2"
            style={{
              backgroundColor: jmdColors.surfaceGrey,
              borderRadius: jmdRadii.lg,
            }}
          >
            <p className="text-[15px] font-bold">No products found</p>
            <p className="text-[13px]" style={{ color: jmdColors.textSecondary }}>
              Try another search term or clear your category filter.
            </p>
            {(search || categoryId) && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategoryId("");
                  fetchProducts({ q: "", catId: "", offset: 0, append: false });
                }}
                className="mt-2 px-4 py-2 text-[13px] font-bold text-white rounded-xl"
                style={{ backgroundColor: jmdColors.primaryBlack }}
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <section className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  imageUrl={p.imageUrl}
                  pricePaise={p.unitPricePaise ?? p.mrpPaise}
                  mrpPaise={p.mrpPaise}
                  unitLabel={formatUnitLabel(p)}
                  cartQty={cartQty[p.id] || 0}
                  isAvailable={p.isAvailable}
                  onAdd={() => handleAdd(p.id)}
                  onIncrement={() => handleQtyChange(p.id, (cartQty[p.id] || 0) + 1)}
                  onDecrement={() => handleQtyChange(p.id, (cartQty[p.id] || 0) - 1)}
                />
              ))}
            </div>

            {products.length < total && (
              <PrimaryButton
                variant="outline"
                label={loadingMore ? "Loading..." : `Load more (${total - products.length} left)`}
                loading={loadingMore}
                onClick={() =>
                  fetchProducts({
                    q: search,
                    catId: categoryId,
                    offset: products.length,
                    append: true,
                  })
                }
              />
            )}
          </section>
        )}
      </main>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 text-[13px] font-bold shadow-lg"
          style={{
            backgroundColor: jmdColors.primaryBlack,
            color: jmdColors.white,
            borderRadius: jmdRadii.pill,
          }}
        >
          {toast}
        </div>
      )}

      {/* Slide-out Menu Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            className="relative z-10 w-[290px] max-w-[85vw] h-full p-5 flex flex-col justify-between"
            style={{ backgroundColor: jmdColors.white }}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <JmdBrandLogo size="sm" />
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setDrawerOpen(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-full"
                  style={{ backgroundColor: jmdColors.surfaceGrey }}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {user ? (
                <div
                  className="p-3.5 space-y-0.5"
                  style={{
                    backgroundColor: jmdColors.surfaceGrey,
                    borderRadius: jmdRadii.md,
                  }}
                >
                  <p className="text-[14px] font-bold truncate">{user.name}</p>
                  <p className="text-[12px] truncate" style={{ color: jmdColors.textSecondary }}>
                    {user.email || user.phone}
                  </p>
                </div>
              ) : (
                <PrimaryButton
                  label="Sign in / Sign up"
                  onClick={() => {
                    setDrawerOpen(false);
                    router.push("/store/auth/login");
                  }}
                />
              )}

              <nav className="space-y-1">
                {[
                  { href: "/store/orders", label: "My Orders", icon: Package },
                  { href: "/store/wishlist", label: "Saved Wishlist", icon: Heart },
                  { href: "/store/lists", label: "Shopping Lists", icon: ListChecks },
                  { href: "/store/account", label: "Account & Addresses", icon: User },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-center gap-3 px-3 py-3 text-[14px] font-bold rounded-xl hover:bg-gray-100"
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2.5 px-3 py-3 text-[14px] font-bold rounded-xl"
                style={{ color: jmdColors.dangerRed }}
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            )}
          </aside>
        </div>
      )}

      {/* Address / Pickup Store Picker Bottom Sheet */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setPickerOpen(false)}
          />
          <div
            className="relative z-10 w-full max-w-[430px] p-5 space-y-4 max-h-[75vh] overflow-y-auto"
            style={{
              backgroundColor: jmdColors.white,
              borderTopLeftRadius: jmdRadii["2xl"],
              borderTopRightRadius: jmdRadii["2xl"],
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-extrabold">
                {mode === "pickup" ? "Select Pickup Store" : "Select Delivery Address"}
              </h2>
              <button
                type="button"
                aria-label="Close picker"
                onClick={() => setPickerOpen(false)}
                className="w-9 h-9 flex items-center justify-center rounded-full"
                style={{ backgroundColor: jmdColors.surfaceGrey }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {mode === "pickup" ? (
              pickupLocations.length === 0 ? (
                <p className="text-[13px]" style={{ color: jmdColors.textSecondary }}>
                  No pickup stores configured right now.
                </p>
              ) : (
                <div className="space-y-2">
                  {pickupLocations.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        setSelectedPickupId(loc.id);
                        setPickerOpen(false);
                      }}
                      className="w-full p-3.5 flex items-center gap-3 text-left"
                      style={{
                        backgroundColor: jmdColors.surfaceGrey,
                        borderRadius: jmdRadii.md,
                        border:
                          selectedPickup?.id === loc.id
                            ? `2px solid ${jmdColors.primaryBlack}`
                            : "2px solid transparent",
                      }}
                    >
                      <Store className="w-4 h-4 shrink-0" />
                      <div>
                        <p className="text-[14px] font-bold">{loc.name}</p>
                        <p className="text-[12px]" style={{ color: jmdColors.textSecondary }}>
                          Ready in 10 min · Self Pickup
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )
            ) : savedAddresses.length === 0 ? (
              <div className="space-y-3">
                <p className="text-[13px]" style={{ color: jmdColors.textSecondary }}>
                  {user
                    ? "You have no saved addresses yet."
                    : "Sign in to select or save a delivery address."}
                </p>
                <PrimaryButton
                  label={user ? "Add Address in Checkout" : "Sign in with Email OTP"}
                  onClick={() => {
                    setPickerOpen(false);
                    router.push(user ? "/store/checkout" : "/store/auth/login");
                  }}
                />
              </div>
            ) : (
              <div className="space-y-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setSelectedAddressId(addr.id);
                      setPickerOpen(false);
                    }}
                    className="w-full p-3.5 flex items-start gap-3 text-left"
                    style={{
                      backgroundColor: jmdColors.surfaceGrey,
                      borderRadius: jmdRadii.md,
                      border:
                        selectedAddress?.id === addr.id
                          ? `2px solid ${jmdColors.primaryBlack}`
                          : "2px solid transparent",
                    }}
                  >
                    <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold">{addr.name} · {addr.type}</p>
                      <p className="text-[12px] truncate" style={{ color: jmdColors.textSecondary }}>
                        {addr.addressLine}, {addr.area}, {addr.city} - {addr.pincode}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
