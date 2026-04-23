/* ════════════════════════════════════════════════════
   api.js — TruthChain Frontend ↔ Backend Connector
   இதை script.js-க்கு முன்னாடி index.html-ல add பண்ணு:
   <script src="api.js"></script>
════════════════════════════════════════════════════ */

const API_BASE = "http://localhost:8000";

/* ─── GENERIC FETCH WRAPPER ─── */
async function apiFetch(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Server error" }));
      throw new Error(err.detail || `HTTP ${res.status}`);
    }
    return await res.json();
  } catch (e) {
    // Backend down → script.js mock fallback automatically handle pannudhu
    console.warn(`[TruthChain API] ${endpoint} failed:`, e.message);
    return null;
  }
}

/* ─── VERIFY PROFILE ─── */
async function apiVerifyProfile(query, platforms, scanDepth) {
  return apiFetch("/api/verify/", {
    method: "POST",
    body: JSON.stringify({ query, platforms, scan_depth: scanDepth }),
  });
}

/* ─── COMPARE PROFILES ─── */
async function apiCompareProfiles(profiles) {
  return apiFetch("/api/verify/compare", {
    method: "POST",
    body: JSON.stringify({ profiles }),
  });
}

/* ─── GET HISTORY ─── */
async function apiGetHistory(limit = 20) {
  return apiFetch(`/api/verify/history?limit=${limit}`);
}

/* ─── REPORT PROFILE ─── */
async function apiReportProfile(username, platform, reason = "") {
  return apiFetch("/api/reports/", {
    method: "POST",
    body: JSON.stringify({ username, platform, reason }),
  });
}

/* ─── DASHBOARD STATS ─── */
async function apiGetDashboardStats() {
  return apiFetch("/api/dashboard/stats");
}

/* ─── UPLOAD FILE ─── */
async function apiUploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  try {
    const res = await fetch(`${API_BASE}/api/upload/`, {
      method: "POST",
      body: formData,
      // Content-Type header set பண்ணாதே — browser automatically set pannudhu
    });
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn("[TruthChain API] Upload failed:", e.message);
    return null;
  }
}

/* ─── HEALTH CHECK ─── */
async function apiHealthCheck() {
  const result = await apiFetch("/health");
  return result !== null;
}

/* ─── AUTO-DETECT BACKEND ─── */
(async () => {
  const isUp = await apiHealthCheck();
  if (isUp) {
    console.log("%c✅ TruthChain Backend Connected (Real Mode)", "color:#34d399;font-weight:bold");
    window.BACKEND_AVAILABLE = true;
  } else {
    console.log("%c⚠ Backend offline — Running in Mock Mode", "color:#f59e0b;font-weight:bold");
    window.BACKEND_AVAILABLE = false;
  }
})();
