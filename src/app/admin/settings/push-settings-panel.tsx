"use client";

import React, { useEffect, useState } from "react";
import { BellRing, AlertTriangle, Send, CheckCircle2, XCircle } from "lucide-react";

interface PushLogRow {
  id: string;
  title: string;
  body: string;
  type: string;
  status: string;
  errorText: string | null;
  fcmMessageId: string | null;
  validateOnly: boolean;
  createdAt: string;
}

export function PushSettingsPanel() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [logs, setLogs] = useState<PushLogRow[]>([]);
  const [title, setTitle] = useState("JMD Cart Test Push");
  const [body, setBody] = useState("Test notification from Admin Settings");
  const [fcmToken, setFcmToken] = useState("");
  const [validateOnly, setValidateOnly] = useState(true);
  const [sending, setSending] = useState(false);
  const [resultMsg, setResultMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/admin/push-test", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setConfigured(Boolean(d.configured));
        setProjectId(d.projectId || null);
        setLogs(d.logs || []);
      })
      .catch(() => {});
  }, []);

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setResultMsg(null);
    try {
      const res = await fetch("/api/admin/push-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, fcmToken, validateOnly }),
      });
      const data = await res.json();
      if (data.logs) setLogs(data.logs);
      setResultMsg({
        ok: data.status === "sent",
        text:
          data.status === "sent"
            ? `Sent (${validateOnly ? "validate_only dry-run" : "live"}): ${data.messageId || "OK"}`
            : `${data.status}: ${data.errorText || "Failed"}`,
      });
    } catch (err) {
      setResultMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Failed to send test push",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      data-testid="push-settings-panel"
      className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BellRing className="w-5 h-5 text-blue-600" />
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Mobile Push Notifications (FCM HTTP v1)
            </h2>
            <p className="text-xs text-gray-500">
              Service-account OAuth2 push dispatch with per-message delivery logging.
            </p>
          </div>
        </div>
        {configured !== null && (
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
              configured
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-800 border-amber-200"
            }`}
          >
            {configured ? `Configured (${projectId})` : "Push Not Configured"}
          </span>
        )}
      </div>

      {configured === false && (
        <div
          data-testid="push-not-configured-banner"
          className="flex items-start gap-2.5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-bold">Push Not Configured</p>
            <p className="mt-0.5">
              FCM HTTP v1 credentials are missing. Set{" "}
              <code className="font-mono bg-white px-1 rounded">FCM_SERVICE_ACCOUNT_JSON</code>{" "}
              (or <code className="font-mono bg-white px-1 rounded">FCM_PROJECT_ID</code>,{" "}
              <code className="font-mono bg-white px-1 rounded">FCM_CLIENT_EMAIL</code>,{" "}
              <code className="font-mono bg-white px-1 rounded">FCM_PRIVATE_KEY</code>) in environment variables.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSendTest} className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Notification Title"
          className="px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
        />
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Notification Body"
          className="px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
        />
        <input
          type="text"
          value={fcmToken}
          onChange={(e) => setFcmToken(e.target.value)}
          placeholder="Target FCM Device Token (optional if device registered)"
          className="px-3 py-2 rounded-xl border border-gray-300 text-xs font-mono"
        />
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={validateOnly}
              onChange={(e) => setValidateOnly(e.target.checked)}
              className="rounded border-gray-300"
            />
            <span>Dry-run (validate_only)</span>
          </label>
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold transition"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? "Sending..." : "Send Test Notification"}</span>
          </button>
        </div>
      </form>

      {resultMsg && (
        <div
          data-testid="push-test-result"
          className={`flex items-center gap-2 p-3 rounded-xl text-xs font-semibold border ${
            resultMsg.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {resultMsg.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{resultMsg.text}</span>
        </div>
      )}

      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
          Notification Delivery Log ({logs.length})
        </h3>
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-bold border-b border-gray-200">
              <tr>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Title</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Error / Message ID</th>
                <th className="px-3 py-2">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-4 text-center text-gray-400">
                    No push notifications logged yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-3 py-2 font-mono font-bold">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] ${
                          log.status === "sent"
                            ? "bg-emerald-50 text-emerald-700"
                            : log.status === "skipped_no_credentials"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-semibold text-gray-900">{log.title}</td>
                    <td className="px-3 py-2 text-gray-600">{log.type}</td>
                    <td className="px-3 py-2 text-gray-600 max-w-xs truncate">
                      {log.errorText || log.fcmMessageId || "—"}
                    </td>
                    <td className="px-3 py-2 text-gray-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
