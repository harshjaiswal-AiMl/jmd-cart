"use client";

import React, { useMemo, useState } from "react";
import {
  ClipboardCheck,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface AuditLine {
  id: string;
  productId: string;
  systemQty: number;
  countedQty: number;
  product: {
    id: string;
    name: string;
    shortCode: string;
  };
}

interface StockAuditRow {
  id: string;
  locationId: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string | Date;
  location: { id: string; name: string; type: string };
  lines: AuditLine[];
}

interface Props {
  initialAudits: StockAuditRow[];
  locations: { id: string; name: string; type: string }[];
  products: { id: string; name: string; shortCode: string }[];
  balances: { productId: string; locationId: string; qty: number }[];
}

export function StockAuditClient({
  initialAudits,
  locations,
  products,
  balances,
}: Props) {
  const [audits, setAudits] = useState<StockAuditRow[]>(initialAudits);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(
    initialAudits[0]?.id ?? null
  );
  const [showNewForm, setShowNewForm] = useState(false);

  // New Audit Form
  const [locationId, setLocationId] = useState(locations[0]?.id ?? "");
  const [skuSearch, setSkuSearch] = useState("");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const balanceMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of balances) {
      m.set(`${b.productId}:${b.locationId}`, b.qty);
    }
    return m;
  }, [balances]);

  const filteredProducts = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    const list = q
      ? products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.shortCode.toLowerCase().includes(q)
        )
      : products;
    return list.slice(0, 25);
  }, [products, skuSearch]);

  const filteredAudits = useMemo(
    () =>
      statusFilter === "ALL"
        ? audits
        : audits.filter((a) => a.status === statusFilter),
    [audits, statusFilter]
  );

  const selectedAudit = useMemo(
    () => audits.find((a) => a.id === selectedAuditId) ?? null,
    [audits, selectedAuditId]
  );

  const handleCreateAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const lines = Object.entries(counts).map(([productId, countedQty]) => ({
      productId,
      countedQty,
    }));
    if (!locationId) {
      setError("Select a location.");
      return;
    }
    if (lines.length === 0) {
      setError("Enter at least one counted product quantity.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/godown/stock-audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locationId, lines }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create audit");
      setAudits((prev) => [data.audit, ...prev]);
      setSelectedAuditId(data.audit.id);
      setShowNewForm(false);
      setCounts({});
      setSuccessMsg(`Created Stock Audit #${data.audit.id.slice(-6)} (${data.audit.lines.length} items).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create audit");
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (auditId: string, action: "APPROVE" | "REJECT") => {
    setBusy(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/godown/stock-audits/${auditId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      setAudits((prev) =>
        prev.map((a) => (a.id === auditId ? { ...a, status: data.audit.status } : a))
      );
      setSuccessMsg(
        action === "APPROVE"
          ? "Audit approved and stock adjustment ledger entries posted."
          : "Audit rejected."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="bg-white rounded-2xl border border-[#dee2e6] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#1f2937] flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#005bea]" />
            Physical Stock Audit & Counting
          </h1>
          <p className="text-xs sm:text-sm text-[#5b6166] mt-0.5">
            Generate count sheets, record physical quantities, review variances, and post stock adjustments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#005bea] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition"
        >
          <Plus className="w-4 h-4" />
          <span>{showNewForm ? "Close Count Sheet" : "New Stock Audit"}</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold">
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

      {showNewForm && (
        <form
          onSubmit={handleCreateAudit}
          className="bg-white rounded-2xl border border-[#dee2e6] p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#474747] mb-1">
                Location *
              </label>
              <select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#dee2e6] text-xs font-semibold"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.type})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#474747] mb-1">
                Search Product / Barcode
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={skuSearch}
                  onChange={(e) => setSkuSearch(e.target.value)}
                  placeholder="Name, short code, or barcode..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#dee2e6] text-xs font-semibold"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#dee2e6] rounded-xl max-h-72 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8f9fa] font-bold text-[#474747] border-b border-[#dee2e6]">
                <tr>
                  <th className="px-3 py-2">Product</th>
                  <th className="px-3 py-2">System Qty</th>
                  <th className="px-3 py-2">Counted Qty</th>
                  <th className="px-3 py-2">Variance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const sysQty = balanceMap.get(`${p.id}:${locationId}`) ?? 0;
                  const hasVal = p.id in counts;
                  const counted = hasVal ? counts[p.id] : sysQty;
                  const variance = hasVal ? counted - sysQty : 0;
                  return (
                    <tr key={p.id}>
                      <td className="px-3 py-2 font-semibold text-[#1f2937]">
                        {p.name}{" "}
                        <span className="text-[#6c757d] font-mono">
                          ({p.shortCode})
                        </span>
                      </td>
                      <td className="px-3 py-2 tabular-nums">{sysQty}</td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min={0}
                          placeholder={String(sysQty)}
                          value={hasVal ? counts[p.id] : ""}
                          onChange={(e) => {
                            const v = parseInt(e.target.value, 10);
                            setCounts((prev) => {
                              const next = { ...prev };
                              if (Number.isNaN(v)) delete next[p.id];
                              else next[p.id] = Math.max(0, v);
                              return next;
                            });
                          }}
                          className="w-24 px-2 py-1 rounded-lg border border-[#dee2e6] text-xs font-bold tabular-nums"
                        />
                      </td>
                      <td
                        className={`px-3 py-2 font-bold tabular-nums ${
                          variance > 0
                            ? "text-emerald-700"
                            : variance < 0
                            ? "text-rose-700"
                            : "text-slate-400"
                        }`}
                      >
                        {hasVal ? (variance > 0 ? `+${variance}` : variance) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold flex items-center gap-2"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Submit Count Sheet ({Object.keys(counts).length} SKUs)</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Audit List */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#dee2e6] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1f2937]">
              Audit History ({filteredAudits.length})
            </h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-[#dee2e6] text-xs font-bold"
            >
              <option value="ALL">All</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          {filteredAudits.length === 0 ? (
            <p className="text-xs text-[#6c757d] py-8 text-center">
              No stock audits found. Click &quot;New Stock Audit&quot; to begin counting.
            </p>
          ) : (
            <div className="space-y-2">
              {filteredAudits.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedAuditId(a.id)}
                  className={`w-full text-left p-3 rounded-xl border transition ${
                    a.id === selectedAuditId
                      ? "bg-blue-50/70 border-[#005bea]"
                      : "bg-[#f8f9fa] border-[#dee2e6] hover:bg-slate-100"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#1f2937]">{a.location.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] ${
                        a.status === "APPROVED"
                          ? "bg-emerald-100 text-emerald-800"
                          : a.status === "REJECTED"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6c757d] mt-1">
                    {a.lines.length} items · {new Date(a.createdAt).toLocaleString()}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Variance Review Detail */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#dee2e6] p-5 space-y-4">
          {!selectedAudit ? (
            <p className="text-xs text-[#6c757d] py-12 text-center">
              Select an audit to review variances and approve adjustments.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dee2e6] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#1f2937]">
                    {selectedAudit.location.name} — Variance Review
                  </h2>
                  <p className="text-xs text-[#6c757d] font-mono">
                    ID: {selectedAudit.id} · Status: {selectedAudit.status}
                  </p>
                </div>
                {selectedAudit.status === "PENDING" && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAction(selectedAudit.id, "REJECT")}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAction(selectedAudit.id, "APPROVE")}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve & Post Adjustments</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto border border-[#dee2e6] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f8f9fa] font-bold text-[#474747] border-b border-[#dee2e6]">
                    <tr>
                      <th className="px-3 py-2">Product</th>
                      <th className="px-3 py-2">System Qty</th>
                      <th className="px-3 py-2">Counted Qty</th>
                      <th className="px-3 py-2">Variance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedAudit.lines.map((ln) => {
                      const diff = ln.countedQty - ln.systemQty;
                      return (
                        <tr key={ln.id}>
                          <td className="px-3 py-2 font-semibold text-[#1f2937]">
                            {ln.product.name}
                          </td>
                          <td className="px-3 py-2 tabular-nums">{ln.systemQty}</td>
                          <td className="px-3 py-2 font-bold tabular-nums">
                            {ln.countedQty}
                          </td>
                          <td
                            className={`px-3 py-2 font-bold tabular-nums ${
                              diff > 0
                                ? "text-emerald-700"
                                : diff < 0
                                ? "text-rose-700"
                                : "text-slate-500"
                            }`}
                          >
                            {diff > 0 ? `+${diff}` : diff}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
