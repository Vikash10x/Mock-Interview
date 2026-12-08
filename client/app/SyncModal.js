"use client";
import { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { getUserId, syncAccount } from "./api";

export default function SyncModal() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [userId, setUserId] = useState("");
  const [inputCode, setInputCode] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedType, setCopiedType] = useState("");

  const performSync = useCallback(async (targetCode) => {
    const clean = targetCode.trim();
    if (!clean || clean.length < 6) {
      setError("Please enter a valid Sync Code.");
      return;
    }
    setLoading(true);
    setError("");
    setStatus("");
    try {
      const res = await syncAccount(clean);
      localStorage.setItem("mock_user_id", res.syncedUserId);
      setUserId(res.syncedUserId);
      setInputCode("");
      setStatus(
        res.mergedCount > 0
          ? `Synced! Merged ${res.mergedCount} session(s) from this device.`
          : "Devices synced! Your interview history is now linked."
      );
      window.dispatchEvent(new Event("mock-sync-updated"));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    const uid = getUserId();
    setUserId(uid);

    // Auto-sync if user opened a ?sync=CODE link
    const params = new URLSearchParams(window.location.search);
    const syncParam = params.get("sync");
    if (syncParam && syncParam !== uid) {
      performSync(syncParam).then(() => {
        const url = new URL(window.location.href);
        url.searchParams.delete("sync");
        window.history.replaceState({}, "", url.toString());
        setOpen(true);
      });
    }
  }, [performSync]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function copyText(text, type) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(""), 2000);
    } catch (_) {}
  }

  const syncLink =
    typeof window !== "undefined" && userId
      ? `${window.location.origin}/?sync=${encodeURIComponent(userId)}`
      : "";

  const modalContent =
    open && mounted
      ? createPortal(
          <div
            className="modal-backdrop"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Multi-Device Sync"
          >
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <h2 style={{ margin: 0 }}>🔐 Multi-Device Sync</h2>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setOpen(false)}
                  aria-label="Close sync modal"
                  title="Close (Esc)"
                >
                  ✕
                </button>
              </div>
              <p className="muted" style={{ fontSize: "0.88rem", margin: "0 0 16px" }}>
                Use your Sync Code or Link to access your interview history &amp; reports on another device (laptop ↔ phone) without creating an account.
              </p>

              <label style={{ marginTop: 0 }}>Your Current Sync Code</label>
              <div className="sync-code-box">
                <span>{userId}</span>
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="chip"
                  onClick={() => copyText(userId, "code")}
                >
                  {copiedType === "code" ? "✓ Code Copied!" : "📋 Copy Sync Code"}
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={() => copyText(syncLink, "link")}
                >
                  {copiedType === "link" ? "✓ Link Copied!" : "🔗 Copy Magic Sync Link"}
                </button>
              </div>

              <div className="or-divider" style={{ margin: "18px 0 10px" }}>
                LINK ANOTHER DEVICE
              </div>

              <label htmlFor="syncInput" style={{ marginTop: 0 }}>
                Paste Sync Code from your other device
              </label>
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                <input
                  id="syncInput"
                  type="text"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value)}
                  placeholder="e.g. usr_abc123_179..."
                />
                <button
                  type="button"
                  className="btn"
                  style={{ marginTop: 0, whiteSpace: "nowrap", padding: "10px 16px" }}
                  onClick={() => performSync(inputCode)}
                  disabled={loading || !inputCode.trim()}
                >
                  {loading ? "Syncing…" : "🔄 Sync"}
                </button>
              </div>

              {status && (
                <p style={{ color: "var(--good)", fontSize: "0.86rem", fontWeight: 600, marginTop: 12, marginBottom: 0 }}>
                  ✓ {status}
                </p>
              )}
              {error && <p className="error" style={{ marginBottom: 0 }}>{error}</p>}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        className="nav-pill"
        onClick={() => {
          setUserId(getUserId());
          setError("");
          setStatus("");
          setOpen(true);
        }}
        title="Sync interview history across laptop & phone"
      >
        <span>🔐</span>
        <span>Sync</span>
      </button>
      {modalContent}
    </>
  );
}
