"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Truck,
  Plus,
  Play,
  Trash2,
  Edit3,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
} from "lucide-react";

interface TemplateLine {
  productId: string;
  productName?: string;
  qty: number;
}

interface TemplateRow {
  id: string;
  vanId: string;
  name: string;
  lines: TemplateLine[];
  updatedAt: string;
}

interface Props {
  initialTemplates: TemplateRow[];
  vans: { id: string; name: string }[];
  salespeople: { id: string; name: string }[];
  products: { id: string; name: string; shortCode: string }[];
}

export function VanTemplatesClient({
  initialTemplates,
  vans,
  salespeople,
  products,
}: Props) {
  const [templates, setTemplates] = useState<TemplateRow[]>(initialTemplates);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [vanId, setVanId] = useState(vans[0]?.id ?? "");
  const [lines, setLines] = useState<TemplateLine[]>([
    { productId: products[0]?.id ?? "", productName: products[0]?.name, qty: 10 },
  ]);

  // Apply template modal state
  const [applying, setApplying] = useState<TemplateRow | null>(null);
  const [applyLines, setApplyLines] = useState<TemplateLine[]>([]);
  const [salespersonId, setSalespersonId] = useState(salespeople[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdLoad, setCreatedLoad] = useState<{
    id: string;
    issueSheetNo: string;
  } | null>(null);

  const openNew = () => {
    setEditingId(null);
    setName("");
    setVanId(vans[0]?.id ?? "");
    setLines([
      { productId: products[0]?.id ?? "", productName: products[0]?.name, qty: 10 },
    ]);
    setShowForm(true);
  };

  const openEdit = (t: TemplateRow) => {
    setEditingId(t.id);
    setName(t.name);
    setVanId(t.vanId);
    setLines(t.lines.length ? t.lines : []);
    setShowForm(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const enriched = lines.map((l) => ({
        productId: l.productId,
        productName: products.find((p) => p.id === l.productId)?.name || l.productName,
        qty: Math.max(1, Math.round(l.qty)),
      }));

      const url = editingId
        ? `/api/godown/van-templates/${editingId}`
        : "/api/godown/van-templates";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vanId, name, lines: enriched }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      const saved: TemplateRow = {
        id: data.template.id,
        vanId: data.template.vanId,
        name: data.template.name,
        lines: data.template.lines,
        updatedAt: data.template.updatedAt,
      };
      setTemplates((prev) =>
        editingId
          ? prev.map((x) => (x.id === editingId ? saved : x))
          : [saved, ...prev]
      );
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save template");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/godown/van-templates/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  };

  const handleApplyTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applying) return;
    setBusy(true);
    setError(null);
    setCreatedLoad(null);
    try {
      const res = await fetch(`/api/godown/van-templates/${applying.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vanId: applying.vanId,
          salespersonId,
          lines: applyLines,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to apply template");
      setCreatedLoad({
        id: data.vanDay.id,
        issueSheetNo: data.vanDay.issueSheetNo,
      });
      setApplying(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Apply failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="bg-white rounded-2xl border border-[#dee2e6] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/godown/van-issues"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#5b6166] hover:text-[#1f2937] mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Van Issues</span>
          </Link>
          <h1 className="text-xl font-extrabold text-[#1f2937] flex items-center gap-2">
            <Truck className="w-5 h-5 text-[#005bea]" />
            Van Loading Templates
          </h1>
          <p className="text-xs sm:text-sm text-[#5b6166]">
            Save reusable daily van-load sheets and apply them with editable quantities in one click.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#005bea] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold"
        >
          <Plus className="w-4 h-4" />
          <span>New Template</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {createdLoad && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-bold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>
              Created today&apos;s Van Load Sheet:{" "}
              <code className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-200">
                {createdLoad.issueSheetNo}
              </code>
            </span>
          </div>
          <Link
            href="/godown/van-issues"
            className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
          >
            Open Van Issues →
          </Link>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSaveTemplate}
          className="bg-white rounded-2xl border border-[#dee2e6] p-5 space-y-4"
        >
          <h2 className="text-sm font-bold text-[#1f2937]">
            {editingId ? "Edit Van Template" : "Create Van Loading Template"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Template Name (e.g. Morning Route A)"
              className="px-3 py-2 rounded-xl border border-[#dee2e6] text-xs font-semibold"
            />
            <select
              value={vanId}
              onChange={(e) => setVanId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#dee2e6] text-xs font-semibold"
            >
              {vans.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            {lines.map((ln, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select
                  value={ln.productId}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, productId: e.target.value } : row
                      )
                    )
                  }
                  className="flex-1 px-3 py-1.5 rounded-lg border border-[#dee2e6] text-xs font-semibold"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.shortCode})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={ln.qty}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((row, i) =>
                        i === idx
                          ? { ...row, qty: Math.max(1, parseInt(e.target.value, 10) || 1) }
                          : row
                      )
                    )
                  }
                  className="w-24 px-3 py-1.5 rounded-lg border border-[#dee2e6] text-xs font-bold tabular-nums"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setLines((prev) => [
                  ...prev,
                  { productId: products[0]?.id ?? "", qty: 5 },
                ])
              }
              className="text-xs font-bold text-[#005bea] hover:underline"
            >
              + Add Product Line
            </button>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-[#dee2e6] text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
            >
              {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Template</span>
            </button>
          </div>
        </form>
      )}

      {applying && (
        <form
          onSubmit={handleApplyTemplate}
          className="bg-white rounded-2xl border-2 border-[#005bea] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1f2937]">
              Apply Template: {applying.name}
            </h2>
            <select
              value={salespersonId}
              onChange={(e) => setSalespersonId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#dee2e6] text-xs font-semibold"
            >
              <option value="">Unassigned Salesperson</option>
              {salespeople.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            {applyLines.map((ln, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold">
                  {ln.productName ||
                    products.find((p) => p.id === ln.productId)?.name ||
                    ln.productId}
                </span>
                <input
                  type="number"
                  min={0}
                  value={ln.qty}
                  onChange={(e) =>
                    setApplyLines((prev) =>
                      prev.map((r, i) =>
                        i === idx
                          ? { ...r, qty: Math.max(0, parseInt(e.target.value, 10) || 0) }
                          : r
                      )
                    )
                  }
                  className="w-24 px-2.5 py-1 rounded-lg border border-[#dee2e6] font-bold tabular-nums"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setApplying(null)}
              className="px-4 py-2 rounded-xl border border-[#dee2e6] text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
            >
              {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Create Today&apos;s Van Load</span>
            </button>
          </div>
        </form>
      )}

      {/* Template List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {templates.length === 0 ? (
          <div className="md:col-span-2 bg-white rounded-2xl border border-[#dee2e6] p-8 text-center text-xs text-[#6c757d]">
            No van loading templates yet. Click &quot;New Template&quot; to create one.
          </div>
        ) : (
          templates.map((t) => {
            const vanName = vans.find((v) => v.id === t.vanId)?.name || t.vanId;
            return (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-[#dee2e6] p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-[#1f2937]">{t.name}</h3>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#eff1f3] text-[#474747]">
                      {vanName}
                    </span>
                  </div>
                  <p className="text-xs text-[#5b6166] mt-1">
                    {t.lines.length} product line(s)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#eff1f3]">
                  <button
                    type="button"
                    onClick={() => {
                      setApplying(t);
                      setApplyLines(t.lines.map((l) => ({ ...l })));
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Apply Template</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(t)}
                    className="px-3 py-1.5 rounded-xl bg-[#eff1f3] hover:bg-slate-200 text-xs font-bold flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(t.id)}
                    className="px-2.5 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center gap-1 ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
