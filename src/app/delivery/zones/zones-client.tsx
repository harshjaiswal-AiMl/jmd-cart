"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { UserRole } from "@prisma/client";
import type { DeliveryZoneSummary } from "@/app/api/delivery/zones/route";
import {
  MapPin,
  RefreshCw,
  ArrowLeft,
  Package,
  Clock,
  Phone,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

interface DeliveryZonesClientProps {
  initialZones: DeliveryZoneSummary[];
  userRole: UserRole;
}

export function DeliveryZonesClient({
  initialZones,
  userRole,
}: DeliveryZonesClientProps) {
  const [zones, setZones] = useState<DeliveryZoneSummary[]>(initialZones);
  const [selectedZoneCode, setSelectedZoneCode] = useState<string | null>(
    initialZones[0]?.code ?? null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedZone = useMemo(
    () => zones.find((z) => z.code === selectedZoneCode) ?? null,
    [zones, selectedZoneCode]
  );

  const totalPending = useMemo(
    () => zones.reduce((s, z) => s + z.pendingCount, 0),
    [zones]
  );

  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/delivery/zones", { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Failed to load zones (${res.status})`);
      }
      const data = await res.json();
      setZones(data.zones || []);
      if (
        data.zones?.length > 0 &&
        !data.zones.some((z: DeliveryZoneSummary) => z.code === selectedZoneCode)
      ) {
        setSelectedZoneCode(data.zones[0].code);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh zones");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-400" />
            <h1 className="text-lg sm:text-xl font-bold text-white">
              Delivery Zones
            </h1>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              {userRole}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {zones.length} zone{zones.length === 1 ? "" : "s"} · {totalPending} pending order{totalPending === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 disabled:opacity-50 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{loading ? "Refreshing..." : "Refresh"}</span>
          </button>
          <Link
            href="/delivery"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Deliveries</span>
          </Link>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs sm:text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty State */}
      {zones.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto text-slate-400">
            <MapPin className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-white">No Zones Assigned Yet</h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
            You do not have any delivery orders assigned to any zone right now. Check back after dispatch assigns routes.
          </p>
          <Link
            href="/delivery"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white border border-slate-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Deliveries</span>
          </Link>
        </div>
      ) : (
        <>
          {/* Zone Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {zones.map((zone) => {
              const isSelected = zone.code === selectedZoneCode;
              return (
                <button
                  key={zone.code}
                  type="button"
                  onClick={() => setSelectedZoneCode(zone.code)}
                  className={`text-left p-4 rounded-2xl border transition flex items-center justify-between gap-3 ${
                    isSelected
                      ? "bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500/40"
                      : "bg-slate-900 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm sm:text-base font-bold text-white truncate">
                        {zone.name}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {zone.code}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-400 mt-1.5">
                      <span>{zone.totalCount} total</span>
                      {zone.estimatedDeliveryHours ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {zone.estimatedDeliveryHours}h SLA
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums ${
                        zone.pendingCount > 0
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                          : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      }`}
                    >
                      {zone.pendingCount} pending
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Filtered Order List for Selected Zone */}
          {selectedZone && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-white">
                    {selectedZone.name} — Orders ({selectedZone.orders.length})
                  </h2>
                  <p className="text-xs text-slate-400">
                    Zone code: <span className="font-mono">{selectedZone.code}</span>
                  </p>
                </div>
                <span className="text-xs font-bold text-emerald-400">
                  {selectedZone.pendingCount} pending
                </span>
              </div>

              {selectedZone.orders.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                  <p className="text-sm font-semibold text-slate-300">
                    No orders in {selectedZone.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    All deliveries for this zone are clear.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedZone.orders.map((order) => (
                    <div
                      key={order.id}
                      className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-emerald-400">
                            #{order.orderNumber}
                          </span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                            {order.status}
                          </span>
                          <span className="text-xs font-bold text-white tabular-nums">
                            ₹{(order.totalPaise / 100).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-white truncate">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-slate-400 line-clamp-2">
                          {order.deliveryAddress}
                        </p>
                        {order.customerPhone && (
                          <p className="text-xs text-slate-400 inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {order.customerPhone}
                          </p>
                        )}
                      </div>

                      <Link
                        href="/delivery"
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shrink-0 transition"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>Open Delivery</span>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
