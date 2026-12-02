"use client";

import React, { useState } from "react";
import { ShopRequestStatus, UserRole } from "@prisma/client";
import {
  ArrowRightLeft,
  Plus,
  CheckCircle2,
  Truck,
  PackageCheck,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface RequestLine {
  id: string;
  productId: string;
  requestedQty: number;
  approvedQty: number | null;
  product: { id: string; name: string; shortCode: string };
}

interface ShopRequestRow {
  id: string;
  requestNumber: string;
  status: ShopRequestStatus;
  notes: string | null;
  createdAt: string | Date;
  lines: RequestLine[];
}

interface PickTaskRow {
  id: string;
  status: string;
  items: unknown;
  notes: string | null;
  order: { id: string; orderNumber: string; status: string };
}

interface Props {
  initialRequests: ShopRequestRow[];
  initialPickTasks: PickTaskRow[];
  products: { id: string; name: string; shortCode: string }[];
  userRole: UserRole;
}

const TIMELINE_STEPS: ShopRequestStatus[] = [
  "PENDING",
  "APPROVED",
  "DISPATCHED",
  "RECEIVED",
];

export function ShopRequestsClient({
  initialRequests,
  initialPickTasks,
  products,
  userRole,
}: Props) {
  const [requests, setRequests] = useState<ShopRequestRow[]>(initialRequests);
  const [pickTasks, setPickTasks] = useState<PickTaskRow[]>(initialPickTasks);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialRequests[0]?.id ?? null
  );
  const [showNew, setShowNew] = useState(false);

  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [qty, setQty] = useState(10);
  const [priority, setPriority] = useState<"NORMAL" | "URGENT">("NORMAL");
  const [notes, setNotes] = useState("");
  const [approvedEdits, setApprovedEdits] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canManageGodown =
    userRole === UserRole.GODOWN ||
    userRole === UserRole.WAREHOUSE_MANAGER ||
    userRole === UserRole.ADMIN ||
    userRole === UserRole.SUPER_ADMIN;

  const selected = requests.find((r) => r.id === selectedId) ?? null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/shop-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priority,
          notes,
          items: [{ productId, qty }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create request");
      setRequests((prev) => [data.request, ...prev]);
      setSelectedId(data.request.id);
      setShowNew(false);
      setNotes("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  };

  const handleTransition = async (
    reqRow: ShopRequestRow,
    status: ShopRequestStatus
  ) => {
    setBusy(true);
    setError(null);
    try {
      const linesPayload = reqRow.lines.map((ln) => ({
        id: ln.id,
        approvedQty:
          ln.id in approvedEdits
            ? approvedEdits[ln.id]
            : ln.approvedQty ?? ln.requestedQty,
      }));
      const res = await fetch(`/api/shop-requests/${reqRow.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, lines: linesPayload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setRequests((prev) =>
        prev.map((r) => (r.id === reqRow.id ? data.request : r))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  };

  const handlePickTask = async (taskId: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/shop-requests/pick-task", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pickTaskId: taskId, status: "PICKED" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Pick task update failed");
      setPickTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: "PICKED" } : t))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="bg-white rounded-2xl border border-[#dee2e6] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#1f2937] flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-[#005bea]" />
            Shop → Godown Stock Requests & Pick Tasks
          </h1>
          <p className="text-xs sm:text-sm text-[#5b6166] mt-0.5">
            Create replenishment slips from Shop, approve partial/full picks from Godown, and track dispatch timeline.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#005bea] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold"
        >
          <Plus className="w-4 h-4" />
          <span>{showNew ? "Close Form" : "New Stock Request"}</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showNew && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-[#dee2e6] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#474747] mb-1">
              Product *
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#dee2e6] text-xs font-semibold"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.shortCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#474747] mb-1">
              Requested Qty *
            </label>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-full px-3 py-2 rounded-xl border border-[#dee2e6] text-xs font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#474747] mb-1">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as "NORMAL" | "URGENT")}
              className="w-full px-3 py-2 rounded-xl border border-[#dee2e6] text-xs font-bold"
            >
              <option value="NORMAL">Normal</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes for godown (e.g. shelf stock low)..."
              className="w-full px-3 py-2 rounded-xl border border-[#dee2e6] text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Submit Request</span>
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Request List */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#dee2e6] p-4 space-y-2">
          <h2 className="text-sm font-bold text-[#1f2937] mb-2">
            Stock Requests ({requests.length})
          </h2>
          {requests.length === 0 ? (
            <p className="text-xs text-[#6c757d] py-8 text-center">
              No stock requests yet.
            </p>
          ) : (
            requests.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedId(r.id)}
                className={`w-full text-left p-3 rounded-xl border transition ${
                  r.id === selectedId
                    ? "bg-blue-50/70 border-[#005bea]"
                    : "bg-[#f8f9fa] border-[#dee2e6] hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="font-mono text-[#1f2937]">{r.requestNumber}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-white border border-[#dee2e6]">
                    {r.status}
                  </span>
                </div>
                <p className="text-[11px] text-[#5b6166] mt-1 truncate">
                  {r.lines.length} item(s) · {r.notes || "No notes"}
                </p>
              </button>
            ))
          )}
        </div>

        {/* Request Timeline & Godown Pick Detail */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#dee2e6] p-5 space-y-4">
          {!selected ? (
            <p className="text-xs text-[#6c757d] py-12 text-center">
              Select a stock request to view timeline and fulfill items.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dee2e6] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#1f2937] font-mono">
                    {selected.requestNumber}
                  </h2>
                  <p className="text-xs text-[#5b6166]">{selected.notes}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {canManageGodown && selected.status === "PENDING" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleTransition(selected, "APPROVED")}
                      className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve Pick</span>
                    </button>
                  )}
                  {canManageGodown && selected.status === "APPROVED" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleTransition(selected, "DISPATCHED")}
                      className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Dispatch to Shop</span>
                    </button>
                  )}
                  {selected.status === "DISPATCHED" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleTransition(selected, "RECEIVED")}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      <span>Mark Received</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Status Timeline */}
              <div className="grid grid-cols-4 gap-2">
                {TIMELINE_STEPS.map((step, i) => {
                  const currentIdx = TIMELINE_STEPS.indexOf(selected.status);
                  const reached = currentIdx >= i;
                  return (
                    <div
                      key={step}
                      className={`p-2 rounded-xl text-center text-[11px] font-bold border ${
                        reached
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : "bg-slate-50 border-slate-200 text-slate-400"
                      }`}
                    >
                      {i + 1}. {step}
                    </div>
                  );
                })}
              </div>

              <div className="overflow-x-auto border border-[#dee2e6] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f8f9fa] font-bold text-[#474747] border-b border-[#dee2e6]">
                    <tr>
                      <th className="px-3 py-2">Product</th>
                      <th className="px-3 py-2">Requested</th>
                      <th className="px-3 py-2">Approved / Picked</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selected.lines.map((ln) => (
                      <tr key={ln.id}>
                        <td className="px-3 py-2 font-semibold">{ln.product.name}</td>
                        <td className="px-3 py-2 tabular-nums">{ln.requestedQty}</td>
                        <td className="px-3 py-2">
                          {canManageGodown && selected.status === "PENDING" ? (
                            <input
                              type="number"
                              min={0}
                              value={
                                ln.id in approvedEdits
                                  ? approvedEdits[ln.id]
                                  : ln.approvedQty ?? ln.requestedQty
                              }
                              onChange={(e) =>
                                setApprovedEdits((prev) => ({
                                  ...prev,
                                  [ln.id]: Math.max(0, parseInt(e.target.value, 10) || 0),
                                }))
                              }
                              className="w-24 px-2 py-1 rounded-lg border border-[#dee2e6] text-xs font-bold tabular-nums"
                            />
                          ) : (
                            <span className="font-bold tabular-nums">
                              {ln.approvedQty ?? ln.requestedQty}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Order-Linked Shop Pick Tasks */}
      <div className="bg-white rounded-2xl border border-[#dee2e6] p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#1f2937]">
          Godown Shop Pick Tasks ({pickTasks.length})
        </h2>
        {pickTasks.length === 0 ? (
          <p className="text-xs text-[#6c757d]">No open shop pick tasks.</p>
        ) : (
          <div className="overflow-x-auto border border-[#dee2e6] rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8f9fa] font-bold border-b border-[#dee2e6]">
                <tr>
                  <th className="px-3 py-2">Order</th>
                  <th className="px-3 py-2">Items</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pickTasks.map((t) => (
                  <tr key={t.id}>
                    <td className="px-3 py-2 font-mono font-bold">{t.order.orderNumber}</td>
                    <td className="px-3 py-2">{Array.isArray(t.items) ? `${t.items.length} item(s)` : "Order items"}</td>
                    <td className="px-3 py-2 font-bold">{t.status}</td>
                    <td className="px-3 py-2">
                      {canManageGodown && t.status !== "PICKED" && (
                        <button
                          type="button"
                          onClick={() => handlePickTask(t.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                        >
                          Mark Picked
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
