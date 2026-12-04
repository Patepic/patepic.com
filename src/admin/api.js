import { toast } from "sonner";
import { API_BASE, client, errorMessage } from "@/lib/api";

export { errorMessage };

const api = client(API_BASE, () => {
  const token = localStorage.getItem("patepic_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
});

// the admin reads straight from the API, so it always shows the latest, not the site's saved copy
export const fetchReviews = (params) => api.get("/reviews", params);

/**
 * After a change, tells patepic.com's worker to update the saved copy visitors read. Only on the live site:
 * locally there's no worker. A failed update isn't a failed save, so it only warns; the daily refresh catches up.
 */
export const refreshSite = async (year) => {
  if (!window.location.hostname.endsWith("patepic.com")) return;
  try {
    const res = await fetch("/api/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("patepic_token")}` },
      body: JSON.stringify(year ? { year } : {}),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch {
    toast.warning("Saved, but the live site didn't update yet. It catches up within a day, or save again to retry.");
  }
};

export const login = (email, password) => api.post("/auth/login", { email, password });

export const fetchMe = () => api.get("/auth/me");

export const adminCreateReview = async (payload) => {
  const data = await api.post("/admin/reviews", payload);
  await refreshSite();
  return data;
};

// a batch of saves passes refresh: false and updates the site once at the end, to stay inside Cloudflare's daily writes
export const adminUpdateReview = async (slug, payload, { refresh = true } = {}) => {
  const data = await api.put(`/admin/reviews/${slug}`, payload);
  if (refresh) await refreshSite();
  return data;
};

export const adminDeleteReview = async (slug) => {
  const data = await api.delete(`/admin/reviews/${slug}`);
  await refreshSite();
  return data;
};

export const adminSearchIgdb = (q) => api.get("/admin/igdb/search", { q });

export const adminFetchIgdbGame = (id) => api.get(`/admin/igdb/games/${id}`);

export const adminFetchHome = () => api.get("/admin/home");

export const adminSaveHome = async (payload) => {
  const data = await api.put("/admin/home", payload);
  await refreshSite();
  return data;
};

export const adminFetchYearInGaming = (year) => api.get(`/admin/year-in-gaming/${year}`);

export const adminSaveYearInGaming = async (year, payload) => {
  const data = await api.put(`/admin/year-in-gaming/${year}`, payload);
  await refreshSite(year);
  return data;
};
