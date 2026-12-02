"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Package,
  Plus,
  Printer,
  Truck,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ShieldAlert,
} from "lucide-react";

interface BoxItem {
  productId: string;
  productName: string;
  qty: number;
}

interface PackageRow {
  id: string;
  boxNumber: number;
  weightKg: number | null;
  notes: string | null;
  items: BoxItem[];
}

interface OrderPackRow {
  id: string;
  orderNumber: string;
  status: string;
  customerName: string;
  deliveryAddress: string;
  items: BoxItem[];
  packages: PackageRow[];
}

export function OrderPackingClient({
  initialOrders,
}: {
  initialOrders: OrderPackRow[];
}) {
  const [orders, setOrders] = useState<OrderPackRow[]>(initialOrders);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    initialOrders[0]?.id ?? null
  );
  const [blockUnpacked, setBlockUnpacked] = useState(true);
  const [weightKg, setWeightKg] = useState("5.0");
  const [boxNotes, setBoxNotes] = useState("");
  const [boxQtyMap, setBoxQtyMap] = useState<Record<string, number>>({});
  const [previewPkg, setPreviewPkg] = useState<PackageRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const packStats = useMemo(() => {
    if (!selectedOrder) return { ordered: 0, packed: 0, unpacked: 0 };
    const ordered = selectedOrder.items.reduce((s, i) => s + i.qty, 0);
    let packed = 0;
    for (const p of selectedOrder.packages) {
      for (const bi of p.items) packed += Number(bi.qty) || 0;
    }
    return { ordered, packed, unpacked: Math.max(0, ordered - packed) };
  }, [selectedOrder]);

  const reloadOrders = async () => {
    const res = await fetch("/api/godown/dispatch/packages", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        orders?: Array<{
          id: string;
          orderNumber: string;
          status: string;
          deliveryAddress: string;
          user?: { name?: string | null } | null;
          items?: Array<{
            productId: string;
            qty: number;
            product?: { name?: string } | null;
          }>;
          packages?: Array<{
            id: string;
            boxNumber: number;
            weightKg: number | null;
            notes: string | null;
            items: unknown;
          }>;
        }>;
      };
      setOrders(
        (data.orders || []).map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          customerName: o.user?.name || "Customer",
          deliveryAddress: o.deliveryAddress,
          items: (o.items || []).map((it) => ({
            productId: it.productId,
            productName: it.product?.name || it.productId,
            qty: it.qty,
          })),
          packages: (o.packages || []).map((p) => ({
            id: p.id,
            boxNumber: p.boxNumber,
            weightKg: p.weightKg,
            notes: p.notes,
            items: Array.isArray(p.items) ? (p.items as BoxItem[]) : [],
          })),
        }))
      );
    }
  };

  const handleAddBox = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setError(null);
    setSuccessMsg(null);

    const assignedItems = selectedOrder.items
      .map((it) => ({
        productId: it.productId,
        productName: it.productName,
        qty: boxQtyMap[it.productId] ?? it.qty,
      }))
      .filter((x) => x.qty > 0);

    if (assignedItems.length === 0) {
      setError("Assign at least 1 unit to the box.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/godown/dispatch/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          boxNumber: selectedOrder.packages.length + 1,
          weightKg: parseFloat(weightKg) || null,
          notes: boxNotes,
          items: assignedItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add box");
      await reloadOrders();
      setBoxNotes("");
      setBoxQtyMap({});
      setSuccessMsg(`Added Box #${data.package.boxNumber} to ${selectedOrder.orderNumber}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add box");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBox = async (pkgId: string) => {
    setBusy(true);
    try {
      await fetch(`/api/godown/dispatch/packages?id=${pkgId}`, {
        method: "DELETE",
      });
      await reloadOrders();
    } finally {
      setBusy(false);
    }
  };

  const handleDispatch = async () => {
    if (!selectedOrder) return;
    setBusy(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/godown/dispatch/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          action: "DISPATCH",
          blockIfUnpacked: blockUnpacked,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Dispatch blocked");
      await reloadOrders();
      setSuccessMsg(`Order ${selectedOrder.orderNumber} dispatched!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dispatch failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="bg-white rounded-2xl border border-[#dee2e6] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/godown/dispatch"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#5b6166] hover:text-[#1f2937] mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dispatch Board</span>
          </Link>
          <h1 className="text-xl font-extrabold text-[#1f2937] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#005bea]" />
            Order Packing Boxes (OrderPackage)
          </h1>
          <p className="text-xs sm:text-sm text-[#5b6166]">
            Pack order items into numbered boxes with weights, print shipping labels, and enforce pack-before-dispatch rules.
          </p>
        </div>

        <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#eff1f3] border border-[#dee2e6] text-xs font-bold text-[#1f2937] cursor-pointer">
          <input
            type="checkbox"
            checked={blockUnpacked}
            onChange={(e) => setBlockUnpacked(e.target.checked)}
          />
          <span>Block dispatch if unpacked</span>
        </label>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Orders List with Box Count */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#dee2e6] p-4 space-y-2">
          <h2 className="text-sm font-bold text-[#1f2937] mb-2">
            Orders ({orders.length})
          </h2>
          {orders.length === 0 ? (
            <p className="text-xs text-[#6c757d] py-8 text-center">
              No active orders to pack.
            </p>
          ) : (
            orders.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  setSelectedOrderId(o.id);
                  setPreviewPkg(null);
                  setError(null);
                }}
                className={`w-full text-left p-3 rounded-xl border transition ${
                  o.id === selectedOrderId
                    ? "bg-blue-50/70 border-[#005bea]"
                    : "bg-[#f8f9fa] border-[#dee2e6] hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="font-mono text-[#1f2937]">{o.orderNumber}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-white border border-[#dee2e6]">
                    {o.packages.length} Box{o.packages.length === 1 ? "" : "es"}
                  </span>
                </div>
                <p className="text-[11px] text-[#5b6166] mt-1">
                  {o.customerName} · <strong>{o.status}</strong>
                </p>
              </button>
            ))
          )}
        </div>

        {/* Packing Workspace */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#dee2e6] p-5 space-y-5">
          {!selectedOrder ? (
            <p className="text-xs text-[#6c757d] py-12 text-center">
              Select an order to pack boxes.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dee2e6] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#1f2937] font-mono">
                    {selectedOrder.orderNumber} — {selectedOrder.packages.length} Box(es)
                  </h2>
                  <p className="text-xs text-[#5b6166]">
                    Packed {packStats.packed} / {packStats.ordered} units
                    {packStats.unpacked > 0 && (
                      <span className="ml-2 text-amber-700 font-bold">
                        ({packStats.unpacked} unpacked)
                      </span>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDispatch}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                    blockUnpacked && packStats.unpacked > 0
                      ? "bg-amber-100 text-amber-900 border border-amber-300"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  }`}
                >
                  {blockUnpacked && packStats.unpacked > 0 ? (
                    <ShieldAlert className="w-4 h-4" />
                  ) : (
                    <Truck className="w-4 h-4" />
                  )}
                  <span>Dispatch Order</span>
                </button>
              </div>

              {/* Add Box Form */}
              <form
                onSubmit={handleAddBox}
                className="p-4 rounded-xl bg-[#f8f9fa] border border-[#dee2e6] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#474747]">
                    Add Box #{selectedOrder.packages.length + 1}
                  </h3>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      placeholder="Weight (kg)"
                      className="w-28 px-2.5 py-1.5 rounded-lg border border-[#dee2e6] bg-white text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={boxNotes}
                      onChange={(e) => setBoxNotes(e.target.value)}
                      placeholder="Box notes (e.g. Fragile)"
                      className="w-44 px-2.5 py-1.5 rounded-lg border border-[#dee2e6] bg-white text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  {selectedOrder.items.map((it) => (
                    <div
                      key={it.productId}
                      className="flex items-center justify-between text-xs bg-white px-3 py-2 rounded-lg border border-[#dee2e6]"
                    >
                      <span className="font-semibold">
                        {it.productName} (Ordered: {it.qty})
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={boxQtyMap[it.productId] ?? it.qty}
                        onChange={(e) =>
                          setBoxQtyMap((prev) => ({
                            ...prev,
                            [it.productId]: Math.max(
                              0,
                              parseInt(e.target.value, 10) || 0
                            ),
                          }))
                        }
                        className="w-20 px-2 py-1 rounded border border-[#dee2e6] text-xs font-bold tabular-nums"
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-[#005bea] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Packing Box</span>
                </button>
              </form>

              {/* Boxes List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedOrder.packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="p-4 rounded-xl border border-[#dee2e6] bg-white space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-[#1f2937]">
                        Box #{pkg.boxNumber}
                      </span>
                      <span className="text-xs font-bold text-[#5b6166]">
                        {pkg.weightKg ? `${pkg.weightKg} kg` : "No weight"}
                      </span>
                    </div>
                    <ul className="text-xs text-[#474747] space-y-0.5">
                      {pkg.items.map((bi, idx) => (
                        <li key={idx}>
                          • {bi.productName} × <strong>{bi.qty}</strong>
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-center gap-2 pt-2 border-t border-[#eff1f3]">
                      <button
                        type="button"
                        onClick={() => setPreviewPkg(pkg)}
                        className="px-2.5 py-1 rounded-lg bg-[#eff1f3] hover:bg-slate-200 text-xs font-bold flex items-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Label Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBox(pkg.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Label Preview Card */}
              {previewPkg && (
                <div
                  data-testid="box-label-preview"
                  className="p-5 rounded-2xl border-2 border-dashed border-[#1f2937] bg-amber-50/40 space-y-2"
                >
                  <div className="flex items-center justify-between border-b border-slate-300 pb-2">
                    <span className="font-mono font-black text-base">
                      JMD CART · BOX {previewPkg.boxNumber} OF {selectedOrder.packages.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-3 py-1 rounded-lg bg-[#1f2937] text-white text-xs font-bold print:hidden"
                    >
                      Print Label
                    </button>
                  </div>
                  <p className="text-xs">
                    <strong>Order:</strong> {selectedOrder.orderNumber} ·{" "}
                    <strong>Weight:</strong> {previewPkg.weightKg || "—"} kg
                  </p>
                  <p className="text-xs">
                    <strong>Ship To:</strong> {selectedOrder.customerName} —{" "}
                    {selectedOrder.deliveryAddress}
                  </p>
                  <p className="text-xs">
                    <strong>Contents:</strong>{" "}
                    {previewPkg.items.map((i) => `${i.productName} (${i.qty})`).join(", ")}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
