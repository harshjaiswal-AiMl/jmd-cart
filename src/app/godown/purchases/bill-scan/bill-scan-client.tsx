"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { recordPurchaseAction } from "../actions";
import {
  ArrowLeft,
  Camera,
  Upload,
  FileText,
  AlertCircle,
  CheckCircle2,
  Plus,
  Trash2,
  Loader2,
  Sparkles,
} from "lucide-react";

interface LocationOpt {
  id: string;
  name: string;
  type: string;
}

interface SupplierOpt {
  id: string;
  name: string;
  phone: string | null;
}

interface CompanyOpt {
  id: string;
  name: string;
  supplierPartyId: string | null;
}

interface ProductOpt {
  id: string;
  name: string;
  shortCode: string | null;
  mrpPaise: number | null;
  gstRateBp: number;
}

interface ReviewLine {
  key: string;
  rawText: string;
  productId: string;
  qty: number;
  rateRs: string;
  gstRateBp: number;
}

interface BillScanClientProps {
  locations: LocationOpt[];
  suppliers: SupplierOpt[];
  companies: CompanyOpt[];
  products: ProductOpt[];
}

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export function BillScanClient({
  locations,
  suppliers,
  companies,
  products,
}: BillScanClientProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [locationId, setLocationId] = useState<string>(locations[0]?.id ?? "");
  const [supplierId, setSupplierId] = useState<string>("");
  const [companyId, setCompanyId] = useState<string>("");

  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanId, setScanId] = useState<string | null>(null);
  const [ocrMeta, setOcrMeta] = useState<{
    engine?: string | null;
    confidence?: number | null;
  } | null>(null);

  // Editable review fields
  const [billNo, setBillNo] = useState("");
  const [billDate, setBillDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [billTotalRs, setBillTotalRs] = useState("");
  const [lines, setLines] = useState<ReviewLine[]>([
    {
      key: "line-1",
      rawText: "",
      productId: products[0]?.id ?? "",
      qty: 1,
      rateRs: products[0]?.mrpPaise ? (products[0].mrpPaise / 100).toFixed(2) : "100.00",
      gstRateBp: products[0]?.gstRateBp ?? 0,
    },
  ]);

  const [savedPurchaseId, setSavedPurchaseId] = useState<string | null>(null);

  const computedTotalPaise = useMemo(() => {
    return lines.reduce((sum, l) => {
      const ratePaise = Math.round((parseFloat(l.rateRs) || 0) * 100);
      return sum + Math.max(0, l.qty) * Math.max(0, ratePaise);
    }, 0);
  }, [lines]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setSavedPurchaseId(null);
    const chosen = e.target.files?.[0] ?? null;
    if (!chosen) return;

    if (!ALLOWED_TYPES.has(chosen.type)) {
      setError(
        `Invalid file type "${chosen.type || chosen.name}". Please upload JPG, PNG, WebP, or PDF.`
      );
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    if (chosen.size > MAX_SIZE_BYTES) {
      setError(
        `File exceeds 10 MB limit (${(chosen.size / (1024 * 1024)).toFixed(1)} MB).`
      );
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    setFile(chosen);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(chosen));
  };

  const handleScanBill = async () => {
    if (!file) {
      setError("Please select a bill image or PDF first.");
      return;
    }
    if (!locationId) {
      setError("Please select a receiving godown/location.");
      return;
    }

    setScanning(true);
    setError(null);
    setSavedPurchaseId(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("locationId", locationId);
      if (supplierId) fd.append("supplierPartyId", supplierId);
      if (companyId) fd.append("companyId", companyId);

      const res = await fetch("/api/godown/purchases/bill-scan", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Scan failed (${res.status})`);
      }

      const scan = data.scan;
      setScanId(scan.id);
      setOcrMeta({
        engine: scan.ocrEngine,
        confidence: scan.ocrConfidence,
      });

      if (scan.billNo) setBillNo(scan.billNo);
      else if (!billNo) setBillNo(`SCAN-${scan.id.slice(-6).toUpperCase()}`);

      if (scan.billDate) {
        setBillDate(new Date(scan.billDate).toISOString().slice(0, 10));
      }
      if (scan.supplierPartyId) {
        setSupplierId(scan.supplierPartyId);
      }
      if (scan.billTotalPaise != null) {
        setBillTotalRs((scan.billTotalPaise / 100).toFixed(2));
      }

      if (Array.isArray(scan.lines) && scan.lines.length > 0) {
        setLines(
          scan.lines.map(
            (
              ln: {
                id: string;
                rawText: string;
                productId?: string | null;
                billedQty?: number;
                ratePaise?: number;
                product?: { gstRateBp?: number } | null;
              },
              idx: number
            ) => ({
              key: ln.id || `ocr-${idx}`,
              rawText: ln.rawText || "",
              productId: ln.productId || products[0]?.id || "",
              qty: Math.max(1, ln.billedQty || 1),
              rateRs:
                ln.ratePaise && ln.ratePaise > 0
                  ? (ln.ratePaise / 100).toFixed(2)
                  : "100.00",
              gstRateBp: ln.product?.gstRateBp ?? 0,
            })
          )
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to scan bill");
    } finally {
      setScanning(false);
    }
  };

  const handleAddLine = () => {
    const first = products[0];
    setLines((prev) => [
      ...prev,
      {
        key: `line-${Date.now()}-${prev.length}`,
        rawText: "",
        productId: first?.id ?? "",
        qty: 1,
        rateRs: first?.mrpPaise ? (first.mrpPaise / 100).toFixed(2) : "100.00",
        gstRateBp: first?.gstRateBp ?? 0,
      },
    ]);
  };

  const handleConfirmPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedPurchaseId(null);

    if (!locationId) {
      setError("Receiving location is required.");
      return;
    }
    if (!billNo.trim()) {
      setError("Supplier bill / invoice number is required.");
      return;
    }
    const validItems = lines.filter(
      (l) => l.productId && l.qty > 0 && parseFloat(l.rateRs) > 0
    );
    if (validItems.length === 0) {
      setError("Add at least one valid product line with quantity and rate > 0.");
      return;
    }

    setSaving(true);
    try {
      const billTotalPaise = billTotalRs
        ? Math.round(parseFloat(billTotalRs) * 100)
        : computedTotalPaise;

      const payload = {
        supplierId: supplierId || null,
        billNo: billNo.trim(),
        billDate,
        locationId,
        billScanId: scanId,
        billTotalPaise,
        idempotencyKey: `bill_scan_${scanId || Date.now()}`,
        items: validItems.map((l) => ({
          productId: l.productId,
          qty: Math.round(l.qty),
          billedQty: Math.round(l.qty),
          acceptedQty: Math.round(l.qty),
          ratePaise: Math.max(1, Math.round(parseFloat(l.rateRs) * 100)),
          gstRateBp: l.gstRateBp,
        })),
      };

      const fd = new FormData();
      fd.append("purchaseData", JSON.stringify(payload));
      const res = await recordPurchaseAction(undefined, fd);
      if (!res.success || !res.purchaseId) {
        throw new Error(res.error || "Failed to record purchase");
      }

      setSavedPurchaseId(res.purchaseId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to confirm purchase"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-[#dee2e6] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/godown/purchases"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5b6166] hover:text-[#1f2937] mb-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Purchases Register</span>
          </Link>
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#005bea]" />
            <h1 className="text-xl font-extrabold text-[#1f2937]">
              Scan Supplier Purchase Bill (OCR)
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#5b6166] mt-0.5">
            Upload a supplier bill photo or PDF, extract line items via OCR, review, and record a linked GRN purchase.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {savedPurchaseId && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              Purchase GRN recorded and linked! Purchase ID:{" "}
              <code className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-200">
                {savedPurchaseId}
              </code>
              {scanId && (
                <>
                  {" "}
                  · Scan ID:{" "}
                  <code className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-200">
                    {scanId}
                  </code>
                </>
              )}
            </span>
          </div>
          <Link
            href="/godown/purchases"
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
          >
            View in Purchases Register →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Upload & Preview */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#dee2e6] p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#1f2937] uppercase tracking-wider">
            1. Upload & Scan Bill
          </h2>

          <label className="block border-2 border-dashed border-[#cbd5e1] hover:border-[#005bea] rounded-2xl p-6 text-center cursor-pointer bg-[#f8fafc] transition">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleFileChange}
              className="hidden"
              data-testid="bill-file-input"
            />
            <Upload className="w-8 h-8 text-[#005bea] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#1f2937]">
              {file ? file.name : "Click to upload bill photo or PDF"}
            </p>
            <p className="text-xs text-[#6c757d] mt-1">
              JPG, PNG, WebP, or PDF (max 10 MB)
            </p>
          </label>

          {previewUrl && file && (
            <div className="rounded-xl border border-[#dee2e6] overflow-hidden bg-slate-100">
              {file.type === "application/pdf" ? (
                <div className="p-6 flex items-center gap-3 text-xs font-semibold text-[#1f2937]">
                  <FileText className="w-6 h-6 text-rose-600" />
                  <span>PDF Ready: {file.name} ({Math.round(file.size / 1024)} KB)</span>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Bill preview"
                  className="w-full max-h-72 object-contain"
                />
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#474747] mb-1">
                Receiving Location *
              </label>
              <select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#dee2e6] bg-white text-xs font-semibold text-[#1f2937]"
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
                Company / Brand (Optional)
              </label>
              <select
                value={companyId}
                onChange={(e) => {
                  const cid = e.target.value;
                  setCompanyId(cid);
                  const found = companies.find((c) => c.id === cid);
                  if (found?.supplierPartyId) {
                    setSupplierId(found.supplierPartyId);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#dee2e6] bg-white text-xs font-semibold text-[#1f2937]"
              >
                <option value="">Auto-detect from bill</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleScanBill}
            disabled={scanning || !file}
            className="w-full py-2.5 px-4 rounded-xl bg-[#005bea] hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition"
          >
            {scanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Scanning Bill with OCR...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Scan & Extract Fields</span>
              </>
            )}
          </button>

          {ocrMeta && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center justify-between">
              <span>
                OCR Engine: <strong>{ocrMeta.engine || "tesseract"}</strong>
              </span>
              {ocrMeta.confidence != null && (
                <span>
                  Confidence: <strong>{Math.round(ocrMeta.confidence)}%</strong>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Review & Confirm Purchase */}
        <form
          onSubmit={handleConfirmPurchase}
          className="lg:col-span-7 bg-white rounded-2xl border border-[#dee2e6] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1f2937] uppercase tracking-wider">
              2. Review & Confirm Purchase GRN
            </h2>
            {scanId && (
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                Linked Scan: {scanId.slice(-8)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#474747] mb-1">
                Supplier Party
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#dee2e6] bg-white text-xs font-semibold text-[#1f2937]"
              >
                <option value="">Walk-in / Unlinked Supplier</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#474747] mb-1">
                Bill / Invoice Number *
              </label>
              <input
                type="text"
                value={billNo}
                onChange={(e) => setBillNo(e.target.value)}
                placeholder="e.g. INV-2026-001"
                required
                className="w-full px-3 py-2 rounded-xl border border-[#dee2e6] text-xs font-semibold text-[#1f2937]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#474747] mb-1">
                Bill Date *
              </label>
              <input
                type="date"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-[#dee2e6] text-xs font-semibold text-[#1f2937]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#474747] mb-1">
                Paper Bill Total (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={billTotalRs}
                onChange={(e) => setBillTotalRs(e.target.value)}
                placeholder={(computedTotalPaise / 100).toFixed(2)}
                className="w-full px-3 py-2 rounded-xl border border-[#dee2e6] text-xs font-semibold text-[#1f2937] tabular-nums"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#474747]">
                Line Items ({lines.length})
              </span>
              <button
                type="button"
                onClick={handleAddLine}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#eff1f3] hover:bg-slate-200 text-xs font-bold text-[#1f2937]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {lines.map((ln, idx) => (
                <div
                  key={ln.key}
                  className="p-3 rounded-xl border border-[#dee2e6] bg-[#f8fafc] space-y-2"
                >
                  {ln.rawText && (
                    <p className="text-[11px] font-mono text-[#5b6166] truncate">
                      OCR: {ln.rawText}
                    </p>
                  )}
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-12 sm:col-span-5">
                      <select
                        value={ln.productId}
                        onChange={(e) => {
                          const pid = e.target.value;
                          const prod = products.find((p) => p.id === pid);
                          setLines((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    productId: pid,
                                    gstRateBp: prod?.gstRateBp ?? row.gstRateBp,
                                  }
                                : row
                            )
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#dee2e6] bg-white text-xs font-semibold text-[#1f2937]"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} {p.shortCode ? `(${p.shortCode})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      <input
                        type="number"
                        min={1}
                        value={ln.qty}
                        onChange={(e) => {
                          const q = Math.max(1, parseInt(e.target.value, 10) || 1);
                          setLines((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, qty: q } : row
                            )
                          );
                        }}
                        placeholder="Qty"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#dee2e6] bg-white text-xs font-semibold tabular-nums"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-3">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={ln.rateRs}
                        onChange={(e) => {
                          const val = e.target.value;
                          setLines((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, rateRs: val } : row
                            )
                          );
                        }}
                        placeholder="Rate ₹"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#dee2e6] bg-white text-xs font-semibold tabular-nums"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2 flex items-center justify-end gap-1">
                      <span className="text-[11px] text-[#5b6166] font-semibold">
                        {ln.gstRateBp / 100}%
                      </span>
                      {lines.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setLines((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Remove line"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#dee2e6] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-bold text-[#1f2937] tabular-nums">
              Calculated Total: ₹{(computedTotalPaise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Recording Purchase...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm & Record Purchase</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
