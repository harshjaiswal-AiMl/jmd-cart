"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { InvoiceWithDetails } from "@/modules/billing/billing.types";
import { formatISTDate, formatISTDateTime } from "@/lib/date";
import { cancelInvoiceAction } from "../actions";

interface EInvoiceAttemptRow {
  id: string;
  action: string;
  provider: string;
  status: string;
  httpStatus: number | null;
  errorMessage: string | null;
  createdAt: Date | string;
}

interface InvoiceDetailClientProps {
  invoice: InvoiceWithDetails & {
    einvoiceStatus?: string | null;
    einvoiceAckNo?: string | null;
    einvoiceAckDate?: Date | string | null;
    einvoiceError?: string | null;
  };
  canCancel: boolean;
  einvoiceAttempts?: EInvoiceAttemptRow[];
}

export function InvoiceDetailClient({
  invoice,
  canCancel,
  einvoiceAttempts = [],
}: InvoiceDetailClientProps) {
  const router = useRouter();
  const [showCancelModal, setShowCancelModal] = useState(false);

  // Esc key: Return to New Sale (POS)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !showCancelModal) {
        e.preventDefault();
        router.push("/shop/pos");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router, showCancelModal]);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [einvBusy, setEinvBusy] = useState(false);
  const [einvMsg, setEinvMsg] = useState<string | null>(null);

  const handleRetryEInvoice = async () => {
    setEinvBusy(true);
    setEinvMsg(null);
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/einvoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idempotencyKey: `retry_${invoice.id}_${Date.now()}` }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEinvMsg(data.error || data.status || "E-Invoice generation failed");
      } else {
        window.location.reload();
      }
    } catch (err) {
      setEinvMsg(err instanceof Error ? err.message : "E-Invoice request failed");
    } finally {
      setEinvBusy(false);
    }
  };

  const handleCancelIrn = async () => {
    setEinvBusy(true);
    setEinvMsg(null);
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/einvoice`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Cancelled by operator" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEinvMsg(data.error || "IRN cancellation failed");
      } else {
        window.location.reload();
      }
    } catch (err) {
      setEinvMsg(err instanceof Error ? err.message : "IRN cancel request failed");
    } finally {
      setEinvBusy(false);
    }
  };

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setCancelling(true);

    try {
      const res = await cancelInvoiceAction(invoice.id, cancelReason);
      if (!res.success) {
        setErrorMsg(res.error || "Failed to cancel invoice");
      } else {
        setShowCancelModal(false);
        window.location.reload();
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Cancellation failed");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top action header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/shop/invoices"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 transition"
          >
            ← Back to Invoices
          </Link>
          <Link
            href="/shop/pos"
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 px-3 py-1.5 rounded-lg border border-blue-200 hover:bg-blue-50 transition flex items-center gap-1.5"
          >
            <span>+ New Sale (POS)</span>
            <kbd className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded text-[10px] font-mono font-bold">Esc</kbd>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold font-mono text-slate-900">
                {invoice.number}
              </h1>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase ${
                  invoice.status === "FINAL"
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                    : invoice.status === "CANCELLED"
                    ? "bg-red-100 text-red-800 border border-red-300"
                    : "bg-slate-100 text-slate-700 border border-slate-300"
                }`}
              >
                {invoice.status}
              </span>
              {invoice.isRevised && (
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold uppercase bg-purple-100 text-purple-900 border border-purple-300">
                  Revised (Rev {invoice.version})
                </span>
              )}
              {Boolean((invoice as any).isPostDated) && (
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold uppercase bg-amber-100 text-amber-900 border border-amber-300">
                  Post-dated
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Bill Date: <strong className="text-slate-800">{formatISTDateTime(invoice.invoiceDate || invoice.createdAt)}</strong>
              {invoice.isRevised && (
                <span className="ml-2 text-purple-600 font-medium">
                  · Revised on {formatISTDateTime(invoice.updatedAt)}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {invoice.status !== "CANCELLED" && (
            <Link
              href={`/shop/pos?edit=${invoice.id}`}
              className="text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-lg shadow-sm flex items-center gap-1.5 transition"
            >
              ✏️ Edit Invoice
            </Link>
          )}
          <Link
            href={`/shop/invoices/${invoice.id}/print?format=cash_receipt`}
            className="text-xs font-bold bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-300 px-3.5 py-2 rounded-lg shadow-sm flex items-center gap-1.5 transition"
          >
            💵 Cash / UPI Bill
          </Link>

          <Link
            href={`/shop/invoices/${invoice.id}/print?format=a5`}
            className="text-xs font-bold bg-white text-rose-800 hover:bg-rose-50 border border-rose-300 px-3.5 py-2 rounded-lg shadow-sm flex items-center gap-1.5 transition"
          >
            📄 A5 Invoice
          </Link>

          <Link
            href={`/shop/invoices/${invoice.id}/print?format=demand_bill`}
            className="text-xs font-bold bg-white text-purple-700 hover:bg-purple-50 border border-purple-300 px-3.5 py-2 rounded-lg shadow-sm flex items-center gap-1.5 transition"
          >
            📋 Demand Bill (DUES)
          </Link>

          <Link
            href={`/shop/invoices/${invoice.id}/print?format=a4`}
            className="text-xs font-bold bg-white text-slate-800 hover:bg-slate-50 border border-slate-300 px-3.5 py-2 rounded-lg shadow-sm flex items-center gap-1.5 transition"
          >
            <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Print A4 Invoice
          </Link>

          {canCancel && invoice.status === "FINAL" && (
            <button
              type="button"
              data-testid="invoice-delete-btn"
              onClick={() => setShowCancelModal(true)}
              className="text-xs font-bold bg-red-600 hover:bg-red-700 text-white px-3.5 py-2 rounded-lg shadow-sm transition"
            >
              Delete / Void Invoice
            </button>
          )}
        </div>
      </div>

      {/* Credit Note Banner if cancelled */}
      {invoice.status === "CANCELLED" && invoice.creditNotes && invoice.creditNotes.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-900">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">Cancelled under Credit Note:</span>
            <span className="font-mono font-bold text-red-700">
              {invoice.creditNotes[0].number}
            </span>
          </div>
          <p className="text-xs text-red-700 mt-1">
            <strong>Reason:</strong> {invoice.creditNotes[0].reason}
          </p>
          <p className="text-xs text-red-600 mt-0.5">
            Stock counter-movements (SALE_CANCEL) have been automatically posted back to{" "}
            {invoice.location?.name || "inventory"}.
          </p>
        </div>
      )}

      {/* E-Invoice (IRP / IRN & QR) Panel */}
      {(invoice.party?.gstin || invoice.einvoiceStatus || invoice.irn) && (
        <div
          data-testid="einvoice-panel"
          className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                GST E-Invoice (IRP)
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                  invoice.einvoiceStatus === "GENERATED"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : invoice.einvoiceStatus === "CANCELLED"
                    ? "bg-slate-100 text-slate-700 border-slate-300"
                    : invoice.einvoiceStatus === "EINVOICE_NOT_CONFIGURED"
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : invoice.einvoiceStatus === "FAILED"
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : "bg-blue-50 text-blue-700 border-blue-200"
                }`}
              >
                {invoice.einvoiceStatus || (invoice.irn ? "GENERATED" : "PENDING")}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {(!invoice.irn || invoice.einvoiceStatus === "FAILED" || invoice.einvoiceStatus === "EINVOICE_NOT_CONFIGURED") && (
                <button
                  type="button"
                  onClick={handleRetryEInvoice}
                  disabled={einvBusy}
                  className="px-3 py-1.5 rounded-lg bg-[#005bea] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold transition"
                >
                  {einvBusy ? "Processing..." : "Generate / Retry IRN"}
                </button>
              )}
              {invoice.irn && invoice.einvoiceStatus !== "CANCELLED" && canCancel && (
                <button
                  type="button"
                  onClick={handleCancelIrn}
                  disabled={einvBusy}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold transition"
                >
                  Cancel IRN (24h)
                </button>
              )}
            </div>
          </div>

          {(invoice.einvoiceError || einvMsg) && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
              {einvMsg || invoice.einvoiceError}
            </div>
          )}

          {invoice.irn && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div className="space-y-1">
                <p className="text-slate-500 font-semibold">IRN</p>
                <p className="font-mono font-bold text-slate-900 break-all">{invoice.irn}</p>
                {invoice.einvoiceAckNo && (
                  <p className="text-slate-600">
                    Ack No: <strong className="font-mono">{invoice.einvoiceAckNo}</strong>
                    {invoice.einvoiceAckDate && ` · ${formatISTDateTime(invoice.einvoiceAckDate)}`}
                  </p>
                )}
              </div>
              {invoice.qr && (
                <div className="space-y-1">
                  <p className="text-slate-500 font-semibold">Signed QR Payload</p>
                  <p className="font-mono text-[11px] text-slate-700 break-all line-clamp-3">
                    {invoice.qr}
                  </p>
                </div>
              )}
            </div>
          )}

          {einvoiceAttempts.length > 0 && (
            <div className="text-[11px] text-slate-500 space-y-1">
              <p className="font-bold uppercase tracking-wider text-slate-600">
                Recent IRP Attempts ({einvoiceAttempts.length})
              </p>
              {einvoiceAttempts.slice(0, 3).map((att) => (
                <div key={att.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1">
                  <span className="font-mono">
                    {att.action} · {att.provider} · <strong>{att.status}</strong>
                    {att.httpStatus ? ` (HTTP ${att.httpStatus})` : ""}
                  </span>
                  <span className="truncate max-w-md text-slate-600">
                    {att.errorMessage || "OK"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Grid of metadata */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Customer / Party */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
            Customer / Party
          </span>
          {invoice.customerName || invoice.customerPhone || invoice.customerAddress ? (
            <div className="space-y-1 text-xs">
              <p className="font-bold text-slate-900 text-sm">
                {invoice.customerName || invoice.party?.name || "Walk-in Customer"}
              </p>
              {invoice.customerPhone && (
                <p className="text-slate-600">Phone: {invoice.customerPhone}</p>
              )}
              {invoice.customerAddress && (
                <p className="text-slate-500">Address: {invoice.customerAddress}</p>
              )}
              {invoice.party?.gstin && (
                <p className="text-slate-600">GSTIN: {invoice.party.gstin}</p>
              )}
            </div>
          ) : invoice.party ? (
            <div className="space-y-1 text-xs">
              <p className="font-bold text-slate-900 text-sm">{invoice.party.name}</p>
              <p className="text-slate-600">Phone: {invoice.party.phone}</p>
              <p className="text-slate-600">
                GSTIN: {invoice.party.gstin || "Unregistered"}
              </p>
              <p className="text-slate-500">{invoice.party.address || "Saharsa"}</p>
            </div>
          ) : (
            <div className="text-xs text-slate-600">
              <p className="font-bold text-slate-900 text-sm">Walk-in Retail Customer</p>
              <p className="text-slate-500 mt-1">Cash / Counter Sale (B2C)</p>
            </div>
          )}
        </div>

        {/* Location & Channel */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
            Sale & Dispatch
          </span>
          <div className="space-y-1 text-xs text-slate-700">
            <p>
              <strong className="text-slate-900">Location:</strong>{" "}
              {invoice.location?.name || "Shop"}
            </p>
            <p>
              <strong className="text-slate-900">Channel:</strong> {invoice.channel}
            </p>
            <p>
              <strong className="text-slate-900">Buyer Tag:</strong>{" "}
              <span className="uppercase font-semibold">{invoice.buyerType || "CUSTOMER"}</span>
            </p>
            <p>
              <strong className="text-slate-900">Billed By:</strong>{" "}
              {invoice.creator?.name || "Staff"}
            </p>
            {(invoice.agentCodeSnapshot || invoice.agentUser?.agentCode) && (
              <p>
                <strong className="text-slate-900">Agent:</strong>{" "}
                <span className="font-mono font-bold bg-amber-50 text-amber-900 border border-amber-200 px-1.5 py-0.5 rounded text-[11px]">
                  {invoice.agentCodeSnapshot || invoice.agentUser?.agentCode}
                </span>{" "}
                <span className="text-slate-500 text-[11px]">
                  ({invoice.agentUser?.name || invoice.creator?.name})
                </span>
              </p>
            )}
          </div>
        </div>

        {/* Payment Summary */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
              Payment Status
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase ${
                  invoice.paymentStatus === "PAID"
                    ? "bg-emerald-100 text-emerald-800"
                    : invoice.paymentStatus === "PARTIAL"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {invoice.paymentStatus}
              </span>
            </div>
            <div className="mt-2 text-xs space-y-0.5 text-slate-600">
              {invoice.payments?.map((p) => (
                <div key={p.id} className="flex justify-between">
                  <span>{p.mode}:</span>
                  <span className="font-mono font-semibold">
                    ₹{(p.amountPaise / 100).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-slate-200 pt-2 mt-2 flex justify-between items-baseline">
            <span className="text-xs font-bold text-slate-700">Grand Total:</span>
            <span className="text-lg font-bold font-mono text-slate-900">
              ₹{(invoice.totalPaise / 100).toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
          <h2 className="text-sm font-bold text-slate-800">
            Invoice Items ({invoice.items.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="p-3 w-8 text-center">#</th>
                <th className="p-3">Product Name</th>
                <th className="p-3 text-center">HSN</th>
                <th className="p-3 text-right">Qty</th>
                <th className="p-3 text-right">MRP</th>
                <th className="p-3 text-right">Rate</th>
                <th className="p-3 text-right">Discount</th>
                <th className="p-3 text-right">Taxable</th>
                <th className="p-3 text-center">GST %</th>
                <th className="p-3 text-right">Tax (₹)</th>
                <th className="p-3 text-right">Line Total (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.items.map((item, idx) => {
                const lineTotal = item.taxablePaise + item.taxPaise;
                return (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="p-3 text-center text-slate-400">{idx + 1}</td>
                    <td className="p-3">
                      <span className="font-bold text-slate-900 block">
                        {item.product.name}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        [{item.product.shortCode}] {item.product.packLabel}
                      </span>
                    </td>
                    <td className="p-3 text-center font-mono text-slate-600">
                      {item.hsn}
                    </td>
                    <td className="p-3 text-right font-bold text-slate-900">
                      {(() => {
                        const packSize = Math.max(1, item.product?.packSize || 1);
                        const unit = (item.unitLabel || (item.product?.packLabel === "Carton" ? "Carton" : "Pcs")).toLowerCase();
                        if (unit === "carton") {
                          const ctn = item.qty / packSize;
                          const ctnStr = Number.isInteger(ctn) ? `${ctn} Carton` : `${ctn.toFixed(2)} Carton`;
                          return (
                            <div className="flex flex-col items-end">
                              <span className="bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded font-black text-xs">
                                {ctnStr}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                                ({item.qty} Pcs)
                              </span>
                            </div>
                          );
                        } else if (unit === "bag") {
                          const bagSize = (item.product as any)?.bagSize || packSize;
                          const bags = item.qty / bagSize;
                          const bagStr = Number.isInteger(bags) ? `${bags} Bag` : `${bags.toFixed(2)} Bag`;
                          return (
                            <div className="flex flex-col items-end">
                              <span className="bg-purple-100 text-purple-900 border border-purple-300 px-2 py-0.5 rounded font-black text-xs">
                                {bagStr}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                                ({item.qty} Pcs)
                              </span>
                            </div>
                          );
                        } else if (unit === "dozen") {
                          const doz = item.qty / 12;
                          const dozStr = Number.isInteger(doz) ? `${doz} Doz` : `${doz.toFixed(2)} Doz`;
                          return (
                            <div className="flex flex-col items-end">
                              <span className="font-bold">{dozStr}</span>
                              <span className="text-[10px] text-slate-500 font-mono">({item.qty} Pcs)</span>
                            </div>
                          );
                        }
                        return <span>{item.qty} Pcs</span>;
                      })()}
                    </td>
                    <td className="p-3 text-right font-mono text-slate-600">
                      ₹{(item.mrpPaise / 100).toFixed(2)}
                    </td>
                    <td className="p-3 text-right font-mono text-slate-800">
                      ₹{(item.unitPricePaise / 100).toFixed(2)}
                    </td>
                    <td className="p-3 text-right text-slate-600">
                      {item.discountBp > 0 ? `${(item.discountBp / 100).toFixed(1)}%` : "-"}
                    </td>
                    <td className="p-3 text-right font-mono text-slate-800">
                      ₹{(item.taxablePaise / 100).toFixed(2)}
                    </td>
                    <td className="p-3 text-center text-slate-600">
                      {(item.gstRateBp / 100).toFixed(0)}%
                    </td>
                    <td className="p-3 text-right font-mono text-slate-800">
                      ₹{(item.taxPaise / 100).toFixed(2)}
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-slate-900">
                      ₹{(lineTotal / 100).toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cancellation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-red-600">
              Cancel Invoice {invoice.number}
            </h3>
            <p className="text-xs text-slate-600">
              Cancelling a finalized invoice will issue an official Credit Note,
              restore product stock back to {invoice.location?.name || "inventory"},
              and reverse party balance. This action cannot be undone.
            </p>
            {(() => {
              const invDate = new Date(invoice.invoiceDate || invoice.createdAt);
              const now = new Date();
              const invYm = invDate.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
              const curYm = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
              if (invYm < curYm) {
                return (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-900 font-semibold">
                    GSTR-1 Notice: This invoice falls in a prior month ({invYm}). Cancelling generates a Credit Note adjustment for GST reconciliation.
                  </div>
                );
              }
              return null;
            })()}
            <div className="flex flex-wrap gap-1.5">
              {["Wrong party", "Wrong item / rate", "Customer cancelled", "Duplicate bill"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCancelReason(preset)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCancel} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Cancellation *
                </label>
                <textarea
                  required
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Customer returned items / Wrong billing details"
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() => setShowCancelModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={cancelling || cancelReason.trim().length < 5}
                  className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg transition disabled:opacity-50"
                >
                  {cancelling ? "Processing..." : "Confirm Cancellation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
