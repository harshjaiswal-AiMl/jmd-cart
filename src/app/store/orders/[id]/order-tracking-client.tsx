"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  X,
  Navigation,
  Copy,
  Check,
  Package,
  Truck,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";
import { StatusTimeline, RiderCard, TimelineStage } from "@/components/design-system";
import { OrderSummary, OrderStatus } from "@/modules/order/order.types";

interface OrderTrackingClientProps {
  order: OrderSummary;
  isOwnerOrAdmin?: boolean;
  mapsApiKey?: string;
}

function formatTime(iso?: string | Date | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function OrderTrackingClient({ order, mapsApiKey = "" }: OrderTrackingClientProps) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [etaSeconds, setEtaSeconds] = useState<number>(190); // 3m:10s live countdown when DISPATCHED
  const [recentered, setRecentered] = useState(false);
  const [chatNotice, setChatNotice] = useState<string | null>(null);

  // Live poll every 10s for real backend status updates
  useEffect(() => {
    if (
      order.status === OrderStatus.DELIVERED ||
      order.status === OrderStatus.CANCELLED
    ) {
      return;
    }
    const interval = setInterval(() => {
      router.refresh();
    }, 10000);
    return () => clearInterval(interval);
  }, [order.status, router]);

  useEffect(() => {
    if (order.status !== OrderStatus.DISPATCHED) return;
    const t = setInterval(() => {
      setEtaSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [order.status]);

  const mins = Math.floor(etaSeconds / 60);
  const secs = String(etaSeconds % 60).padStart(2, "0");
  const etaChipText = `${mins}m:${secs}s`;

  const isPackingDone = (
    [
      OrderStatus.PROCESSING,
      OrderStatus.DISPATCHED,
      OrderStatus.DELIVERED,
    ] as OrderStatus[]
  ).includes(order.status);

  const isOnTheWay = order.status === OrderStatus.DISPATCHED;
  const isDelivered = order.status === OrderStatus.DELIVERED;
  const isCancelled = order.status === OrderStatus.CANCELLED;

  const stages: TimelineStage[] = [
    {
      id: "packing",
      label: "Packing your order",
      timestamp: formatTime(order.createdAt),
      status: isDelivered || isOnTheWay ? "completed" : isPackingDone ? "active" : "active",
      icon: <Package className="w-4 h-4" />,
    },
    {
      id: "on-the-way",
      label: "Rider on the way",
      timestamp:
        isOnTheWay || isDelivered ? formatTime(order.updatedAt) : null,
      status: isDelivered ? "completed" : isOnTheWay ? "active" : "pending",
      icon: <Truck className="w-4 h-4" />,
      etaText: isOnTheWay ? etaChipText : null,
    },
    {
      id: "arrived",
      label: "Order has arrived",
      timestamp: isDelivered ? formatTime(order.deliveredAt) : null,
      status: isDelivered ? "completed" : "pending",
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
  ];

  const headingText = isCancelled
    ? "Order Cancelled"
    : isDelivered
      ? "Your Grocery Has Arrived"
      : "Your Grocery On The Way";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="min-h-screen max-w-[430px] mx-auto relative flex flex-col justify-between overflow-hidden"
      style={{
        backgroundColor: "#E9ECEF",
        color: jmdColors.textPrimary,
        fontFamily: jmdTypography.fontFamily,
      }}
    >
      {/* Top Map Backdrop (Google Maps when key configured, else street-grid SVG) */}
      <div className="relative flex-1 min-h-[300px] w-full overflow-hidden">
        {mapsApiKey ? (
          <iframe
            title="Delivery location map"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            src={`https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(mapsApiKey)}&q=${encodeURIComponent(order.deliveryAddress || "Saharsa, Bihar, India")}&zoom=15`}
            className="absolute inset-0 w-full h-full border-0 pointer-events-none opacity-90"
          />
        ) : (
          <svg
            viewBox="0 0 430 420"
            className="absolute inset-0 w-full h-full object-cover"
            aria-hidden="true"
          >
            <rect width="430" height="420" fill="#EAEEF2" />
            <path d="M0 90 L430 40 M0 180 L430 130 M0 270 L430 220 M80 0 L140 420 M210 0 L260 420 M330 0 L390 420" stroke="#FFFFFF" strokeWidth="10" fill="none" />
            <path d="M40 30 L170 200 L380 170" stroke="#DCE2E8" strokeWidth="5" fill="none" />
            <rect x="260" y="65" width="75" height="55" rx="8" fill="#D4EDDA" />
            <rect x="65" y="210" width="90" height="65" rx="8" fill="#D4EDDA" />
          </svg>
        )}

        {/* Top Bar */}
        <header className="relative z-10 px-4 pt-4 flex items-center justify-between">
          <Link
            href="/store/account?tab=orders"
            aria-label="Back to orders"
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/90 shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-[17px] font-bold">Your Order</h1>
          <div className="w-10" />
        </header>

        {/* Floating X and Recenter buttons on right (matches ref-4) */}
        <div className="relative z-10 flex flex-col gap-2 items-end pr-4 pt-4">
          <Link
            href="/store"
            aria-label="Close tracking"
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white shadow-sm"
          >
            <X className="w-4 h-4" />
          </Link>
          <button
            type="button"
            aria-label="Recenter map"
            onClick={() => setRecentered((v) => !v)}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white shadow-sm"
          >
            <Navigation className="w-4 h-4" />
          </button>
        </div>

        {/* Delivery Destination Pin (green pulse matching ref-4) */}
        <div
          className={`absolute top-[42%] left-[38%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-transform ${
            recentered ? "scale-110" : "scale-100"
          }`}
        >
          <span
            className="w-16 h-16 rounded-full animate-ping"
            style={{ backgroundColor: jmdColors.mapPulseRing }}
          />
          <span
            className="absolute w-10 h-10 rounded-full flex items-center justify-center"
            style={{ backgroundColor: "rgba(34,197,94,0.3)" }}
          >
            <span
              className="w-4 h-4 rounded-full border-2 border-white"
              style={{ backgroundColor: jmdColors.primaryBlack }}
            />
          </span>
        </div>
      </div>

      {/* Bottom White Sheet (matches ref-4) */}
      <section
        className="relative z-20 px-5 pt-6 pb-6 space-y-5 shadow-[0_-8px_30px_rgba(0,0,0,0.06)]"
        style={{
          backgroundColor: jmdColors.white,
          borderTopLeftRadius: jmdRadii["2xl"],
          borderTopRightRadius: jmdRadii["2xl"],
        }}
      >
        <div className="space-y-2 pb-3 border-b" style={{ borderColor: jmdColors.borderSubtle }}>
          <h2 className="text-[22px] leading-[28px] font-extrabold tracking-tight">
            {headingText}
          </h2>
          <div>
            <p className="text-[11px] font-medium" style={{ color: jmdColors.textSecondary }}>
              Transaction ID
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[14px] font-extrabold tracking-wide">
                {order.orderNumber}
              </span>
              <button
                type="button"
                aria-label="Copy Order ID"
                onClick={handleCopy}
                className="p-1 rounded-md hover:bg-gray-100"
                style={{ color: jmdColors.textSecondary }}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Status Timeline */}
        <StatusTimeline stages={stages} />

        {/* Live GPS disclaimer when no rider GPS feed exists */}
        <p className="text-[11px]" style={{ color: jmdColors.textMuted }}>
          Showing real-time order status &amp; ETA. Live rider GPS coordinates are not streamed by this hub.
        </p>

        {/* Black RiderCard */}
        {order.assignedDeliveryUserName ? (
          <RiderCard
            name={order.assignedDeliveryUserName}
            phone={order.assignedDeliveryUserPhone}
            onChatClick={() =>
              setChatNotice(`Call ${order.assignedDeliveryUserName} directly for delivery updates.`)
            }
          />
        ) : (
          <div
            className="p-3.5 text-[13px] font-semibold"
            style={{
              backgroundColor: jmdColors.surfaceGrey,
              color: jmdColors.textSecondary,
              borderRadius: jmdRadii.lg,
            }}
          >
            Assigning a delivery partner for your order...
          </div>
        )}

        {chatNotice && (
          <p className="text-[12px] font-semibold text-center" style={{ color: jmdColors.textSecondary }}>
            {chatNotice}
          </p>
        )}

        {order.invoiceId && (
          <Link
            href={`/store/orders/${order.id}/invoice`}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 text-[13px] font-bold rounded-xl"
            style={{
              backgroundColor: jmdColors.surfaceGrey,
              color: jmdColors.textPrimary,
            }}
          >
            <FileText className="w-4 h-4" />
            <span>View GST Tax Invoice</span>
          </Link>
        )}
      </section>
    </div>
  );
}
