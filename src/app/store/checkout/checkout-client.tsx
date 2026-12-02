"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useFormState, useFormStatus } from "react-dom";
import { ArrowLeft, Check, MapPin, Plus, Store } from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";
import {
  PrimaryButton,
  SegmentedToggle,
  FulfillmentMode,
} from "@/components/design-system";
import { CartSummary } from "@/modules/cart/cart.service";
import { DeliveryZone } from "@/modules/delivery/delivery.types";
import { SavedAddressDto, UserAddressType } from "@/modules/address/address.types";
import { PaymentModeSettings } from "@/modules/settings/settings.types";
import { checkoutCartAction, CheckoutActionResult } from "./actions";
import { saveUserAddressAction } from "./address-actions";

interface CheckoutClientProps {
  cart: CartSummary;
  deliveryZones: DeliveryZone[];
  paymentSettings: PaymentModeSettings;
  categories?: Array<{ id: string; name: string }>;
  savedAddresses?: SavedAddressDto[];
  isCreditParty?: boolean;
  creditPartyName?: string;
  userPhone?: string;
  userName?: string;
  userAddress?: string;
  userGstin?: string;
}

function formatINR(paise: number): string {
  const rupees = paise / 100;
  return `₹${rupees.toFixed(paise % 100 === 0 ? 0 : 2)}`;
}

function PlaceOrderButton({ totalLabel }: { totalLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <PrimaryButton
      type="submit"
      label={`Place Order · ${totalLabel}`}
      loading={pending}
    />
  );
}

export function CheckoutClient({
  cart,
  deliveryZones,
  paymentSettings,
  savedAddresses = [],
  isCreditParty = false,
  creditPartyName = "",
  userPhone = "",
  userName = "",
}: CheckoutClientProps) {
  const [state, formAction] = useFormState<CheckoutActionResult | undefined, FormData>(
    checkoutCartAction,
    undefined
  );

  const [mode, setMode] = useState<FulfillmentMode>("delivery");
  const [addresses, setAddresses] = useState<SavedAddressDto[]>(savedAddresses);
  const initialAddr = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
  const [selectedAddressId, setSelectedAddressId] = useState<string>(initialAddr?.id || "");
  const [selectedZoneCode, setSelectedZoneCode] = useState<string>(
    deliveryZones[0]?.code || "LOCAL"
  );
  const [paymentMode, setPaymentMode] = useState<string>(
    paymentSettings.codEnabled ? "CASH" : paymentSettings.upiDeliveryEnabled ? "UPI" : "CREDIT"
  );
  const [contactPhone, setContactPhone] = useState(
    initialAddr?.phone || userPhone.replace(/^\+91/, "") || ""
  );
  const [showAddAddress, setShowAddAddress] = useState(savedAddresses.length === 0);
  const [newAddr, setNewAddr] = useState({
    name: userName || "",
    phone: userPhone.replace(/^\+91/, "") || "",
    addressLine: "",
    area: "",
    city: "Saharsa",
    state: "Bihar",
    pincode: "852201",
    type: "HOME" as UserAddressType,
  });
  const [addrBusy, setAddrBusy] = useState(false);
  const [addrErr, setAddrErr] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const m = window.localStorage.getItem("jmd_fulfillment_mode");
    if (m === "pickup" || m === "delivery") setMode(m);
  }, []);

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) || addresses[0];
  const selectedZone =
    deliveryZones.find((z) => z.code === selectedZoneCode) || deliveryZones[0];

  const deliveryFeePaise =
    mode === "pickup"
      ? 0
      : selectedZone
        ? cart.totalPaise >= selectedZone.freeDeliveryThresholdPaise
          ? 0
          : selectedZone.deliveryChargePaise
        : 0;

  const finalTotalPaise = cart.totalPaise + deliveryFeePaise;

  const effectiveAddressString =
    mode === "pickup"
      ? "SELF PICKUP — jmdcart Retail Shop"
      : selectedAddress
        ? `${selectedAddress.addressLine}, ${selectedAddress.area}, ${selectedAddress.city} - ${selectedAddress.pincode}`
        : `${newAddr.addressLine}, ${newAddr.area}, ${newAddr.city} - ${newAddr.pincode}`;

  const handleSaveNewAddress = async () => {
    setAddrBusy(true);
    setAddrErr(null);
    const res = await saveUserAddressAction({
      name: newAddr.name,
      phone: newAddr.phone,
      addressLine: newAddr.addressLine,
      area: newAddr.area,
      city: newAddr.city,
      state: newAddr.state,
      pincode: newAddr.pincode,
      type: newAddr.type,
      isDefault: addresses.length === 0,
    });
    if (res.success && res.address) {
      setAddresses((prev) => [res.address!, ...prev]);
      setSelectedAddressId(res.address.id);
      setContactPhone(res.address.phone);
      setShowAddAddress(false);
    } else {
      setAddrErr(res.error || "Could not save address");
    }
    setAddrBusy(false);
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
            href="/store/cart"
            aria-label="Back to bag"
            className="w-11 h-11 flex items-center justify-center rounded-full"
            style={{ backgroundColor: jmdColors.surfaceGrey }}
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-[18px] font-bold">Checkout</h1>
          <div className="w-11" />
        </header>

        <form action={formAction} className="px-4 space-y-5">
          <input type="hidden" name="deliveryZoneCode" value={selectedZoneCode} />
          <input type="hidden" name="deliveryAddress" value={effectiveAddressString} />
          <input type="hidden" name="contactPhone" value={contactPhone} />
          <input type="hidden" name="paymentMode" value={paymentMode} />
          <input
            type="hidden"
            name="customerNotes"
            value={mode === "pickup" ? "SELF PICKUP" : ""}
          />

          {state?.error && (
            <div
              role="alert"
              className="p-3.5 text-[13px] font-semibold"
              style={{
                backgroundColor: jmdColors.dangerBg,
                color: jmdColors.dangerRed,
                borderRadius: jmdRadii.sm,
              }}
            >
              {state.error}
            </div>
          )}

          {/* Fulfillment Toggle */}
          <div
            className="p-3 flex items-center justify-between"
            style={{
              backgroundColor: jmdColors.primaryBlack,
              borderRadius: jmdRadii.lg,
            }}
          >
            <span className="text-[13px] font-bold text-white pl-2">
              Order Type
            </span>
            <SegmentedToggle
              value={mode}
              onChange={(m) => {
                setMode(m);
                if (typeof window !== "undefined") {
                  window.localStorage.setItem("jmd_fulfillment_mode", m);
                }
              }}
            />
          </div>

          {/* Address or Pickup Info */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-extrabold uppercase tracking-wide">
                {mode === "pickup" ? "Pickup Store" : "Delivery Address"}
              </h2>
              {mode === "delivery" && (
                <button
                  type="button"
                  onClick={() => setShowAddAddress((v) => !v)}
                  className="text-[12px] font-bold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showAddAddress ? "Cancel" : "Add New"}
                </button>
              )}
            </div>

            {mode === "pickup" ? (
              <div
                className="p-4 flex items-center gap-3"
                style={{
                  backgroundColor: jmdColors.surfaceGrey,
                  borderRadius: jmdRadii.lg,
                }}
              >
                <Store className="w-5 h-5 shrink-0" />
                <div>
                  <p className="text-[14px] font-bold">jmdcart Retail Shop</p>
                  <p className="text-[12px]" style={{ color: jmdColors.textSecondary }}>
                    Ready for counter pickup in ~10 minutes · Free
                  </p>
                </div>
              </div>
            ) : showAddAddress ? (
              <div
                className="p-4 space-y-3"
                style={{
                  backgroundColor: jmdColors.surfaceGrey,
                  borderRadius: jmdRadii.lg,
                }}
              >
                {addrErr && (
                  <p className="text-[12px] font-semibold" style={{ color: jmdColors.dangerRed }}>
                    {addrErr}
                  </p>
                )}
                <input
                  type="text"
                  placeholder="Recipient Name"
                  value={newAddr.name}
                  onChange={(e) => setNewAddr((p) => ({ ...p, name: e.target.value }))}
                  className="w-full h-11 px-3 text-[14px] bg-white rounded-xl outline-none"
                />
                <input
                  type="tel"
                  placeholder="10-digit Mobile"
                  value={newAddr.phone}
                  onChange={(e) =>
                    setNewAddr((p) => ({
                      ...p,
                      phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                    }))
                  }
                  className="w-full h-11 px-3 text-[14px] bg-white rounded-xl outline-none"
                />
                <input
                  type="text"
                  placeholder="House / Flat / Shop No."
                  value={newAddr.addressLine}
                  onChange={(e) => setNewAddr((p) => ({ ...p, addressLine: e.target.value }))}
                  className="w-full h-11 px-3 text-[14px] bg-white rounded-xl outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Area / Locality"
                    value={newAddr.area}
                    onChange={(e) => setNewAddr((p) => ({ ...p, area: e.target.value }))}
                    className="h-11 px-3 text-[14px] bg-white rounded-xl outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Pincode"
                    value={newAddr.pincode}
                    onChange={(e) => setNewAddr((p) => ({ ...p, pincode: e.target.value }))}
                    className="h-11 px-3 text-[14px] bg-white rounded-xl outline-none"
                  />
                </div>
                <PrimaryButton
                  type="button"
                  label="Save Address"
                  loading={addrBusy}
                  onClick={handleSaveNewAddress}
                />
              </div>
            ) : (
              <div className="space-y-2">
                {addresses.map((addr) => {
                  const active = selectedAddress?.id === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(addr.id);
                        setContactPhone(addr.phone);
                      }}
                      className="w-full p-3.5 flex items-start justify-between gap-3 text-left"
                      style={{
                        backgroundColor: jmdColors.surfaceGrey,
                        borderRadius: jmdRadii.lg,
                        border: active
                          ? `2px solid ${jmdColors.primaryBlack}`
                          : "2px solid transparent",
                      }}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold">
                            {addr.name} · {addr.type}
                          </p>
                          <p
                            className="text-[12px] truncate"
                            style={{ color: jmdColors.textSecondary }}
                          >
                            {addr.addressLine}, {addr.area}, {addr.city} - {addr.pincode}
                          </p>
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Delivery Zone (when delivery) */}
          {mode === "delivery" && deliveryZones.length > 0 && (
            <section className="space-y-2">
              <label htmlFor="zone-select" className="block text-[13px] font-bold">
                Delivery Zone
              </label>
              <select
                id="zone-select"
                value={selectedZoneCode}
                onChange={(e) => setSelectedZoneCode(e.target.value)}
                className="w-full h-12 px-3.5 text-[14px] font-semibold outline-none"
                style={{
                  backgroundColor: jmdColors.surfaceGrey,
                  borderRadius: jmdRadii.md,
                }}
              >
                {deliveryZones.map((z) => (
                  <option key={z.code} value={z.code}>
                    {z.name} ({z.deliveryChargePaise === 0 ? "Free" : formatINR(z.deliveryChargePaise)})
                  </option>
                ))}
              </select>
            </section>
          )}

          {/* Payment Method */}
          <section className="space-y-2">
            <h2 className="text-[14px] font-extrabold uppercase tracking-wide">
              Payment Method
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {paymentSettings.codEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMode("CASH")}
                  className="p-3 text-[13px] font-bold text-left"
                  style={{
                    backgroundColor:
                      paymentMode === "CASH"
                        ? jmdColors.primaryBlack
                        : jmdColors.surfaceGrey,
                    color:
                      paymentMode === "CASH"
                        ? jmdColors.white
                        : jmdColors.textPrimary,
                    borderRadius: jmdRadii.md,
                  }}
                >
                  Cash on Delivery
                </button>
              )}
              {paymentSettings.upiDeliveryEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMode("UPI")}
                  className="p-3 text-[13px] font-bold text-left"
                  style={{
                    backgroundColor:
                      paymentMode === "UPI"
                        ? jmdColors.primaryBlack
                        : jmdColors.surfaceGrey,
                    color:
                      paymentMode === "UPI"
                        ? jmdColors.white
                        : jmdColors.textPrimary,
                    borderRadius: jmdRadii.md,
                  }}
                >
                  UPI on Delivery
                </button>
              )}
              {isCreditParty && (
                <button
                  type="button"
                  onClick={() => setPaymentMode("CREDIT")}
                  className="col-span-2 p-3 text-[13px] font-bold text-left"
                  style={{
                    backgroundColor:
                      paymentMode === "CREDIT"
                        ? jmdColors.primaryBlack
                        : jmdColors.surfaceGrey,
                    color:
                      paymentMode === "CREDIT"
                        ? jmdColors.white
                        : jmdColors.textPrimary,
                    borderRadius: jmdRadii.md,
                  }}
                >
                  Party Credit ({creditPartyName})
                </button>
              )}
            </div>
          </section>

          {/* Bill Summary */}
          <section
            className="p-4 space-y-2 text-[13px]"
            style={{
              backgroundColor: jmdColors.surfaceGrey,
              borderRadius: jmdRadii.lg,
            }}
          >
            <div className="flex justify-between">
              <span style={{ color: jmdColors.textSecondary }}>
                Subtotal ({cart.totalPieces} items)
              </span>
              <span className="font-bold">{formatINR(cart.totalPaise)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: jmdColors.textSecondary }}>
                {mode === "pickup" ? "Store Pickup" : "Delivery Fee"}
              </span>
              <span className="font-bold">
                {deliveryFeePaise === 0 ? "FREE" : formatINR(deliveryFeePaise)}
              </span>
            </div>
            <div
              className="flex justify-between text-[15px] font-extrabold pt-2 border-t"
              style={{ borderColor: jmdColors.borderSubtle }}
            >
              <span>Total Payable</span>
              <span>{formatINR(finalTotalPaise)}</span>
            </div>
          </section>

          <PlaceOrderButton totalLabel={formatINR(finalTotalPaise)} />
        </form>
      </div>
    </div>
  );
}
