"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ListChecks,
  Plus,
  ShoppingCart,
  Trash2,
  Edit3,
  Check,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";

interface ListItemRow {
  id: string;
  productId: string;
  quantity: number;
  unit: string;
  product: {
    id: string;
    name: string;
    mrpPaise: number | null;
    priceCPaise: number | null;
  };
}

interface SavedListRow {
  id: string;
  name: string;
  items: ListItemRow[];
}

export function StoreListsClient({
  initialLists,
}: {
  initialLists: SavedListRow[];
}) {
  const [lists, setLists] = useState<SavedListRow[]>(initialLists);
  const [newName, setNewName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const reload = async () => {
    const res = await fetch("/api/store/lists", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setLists(d.lists || []);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/store/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), items: [] }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to create list");
      setNewName("");
      await reload();
      setMsg("Saved shopping list created.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const handleRename = async (id: string) => {
    if (!renameVal.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/store/lists/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: renameVal.trim() }),
      });
      if (res.ok) {
        setRenamingId(null);
        await reload();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    try {
      await fetch(`/api/store/lists/${id}`, { method: "DELETE" });
      setLists((prev) => prev.filter((l) => l.id !== id));
    } finally {
      setBusy(false);
    }
  };

  const handleAddAllToCart = async (id: string) => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/store/lists/${id}`, { method: "POST" });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Add to cart failed");
      setMsg(`Added ${d.addedCount ?? 0} item(s) to your cart!`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div>
          <Link
            href="/store"
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </Link>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-[#005bea]" />
            Saved Shopping Lists
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Save monthly kirana & wholesale reorder lists and add all items to cart in one click.
          </p>
        </div>

        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New list name (e.g. Monthly Kirana)..."
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
          />
          <button
            type="submit"
            disabled={busy || !newName.trim()}
            className="px-4 py-2 rounded-xl bg-[#005bea] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            <span>Create List</span>
          </button>
        </form>
      </div>

      {err && (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}
      {msg && (
        <div className="flex items-center justify-between gap-2 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {msg}
          </span>
          <Link href="/store/cart" className="font-bold underline">
            View Cart →
          </Link>
        </div>
      )}

      {lists.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <ListChecks className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="text-base font-bold text-slate-800">
            No Saved Lists Yet
          </h2>
          <p className="text-xs text-slate-500">
            Create a list above or click &quot;Save to List&quot; on any product page.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {lists.map((list) => (
            <div
              key={list.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  {renamingId === list.id ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        type="text"
                        value={renameVal}
                        onChange={(e) => setRenameVal(e.target.value)}
                        className="flex-1 px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => handleRename(list.id)}
                        className="p-1.5 rounded-lg bg-emerald-600 text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <h3 className="text-base font-bold text-slate-900">
                      {list.name}
                    </h3>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingId(list.id);
                        setRenameVal(list.name);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                      title="Rename list"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(list.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      title="Delete list"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {list.items.length === 0 ? (
                  <p className="text-xs text-slate-400">No items added yet.</p>
                ) : (
                  <ul className="text-xs text-slate-700 space-y-1">
                    {list.items.map((it) => (
                      <li key={it.id} className="flex justify-between">
                        <span>{it.product.name}</span>
                        <span className="font-bold">× {it.quantity}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <button
                type="button"
                disabled={busy || list.items.length === 0}
                onClick={() => handleAddAllToCart(list.id)}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add All to Cart ({list.items.length})</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
