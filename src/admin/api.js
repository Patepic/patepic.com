import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";

export { errorMessage };

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("patepic_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// the admin reads straight from the API, so it always shows the latest, not the site's saved copy
export const fetchReviews = async (params = {}) => {
  const { data } = await api.get("/reviews", { params });
  return data;
};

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

export const login = async (email, password) => {
  const { data } = await api.post("/auth/login", { email, password });
  return data;
};

export const fetchMe = async () => {
  const { data } = await api.get("/auth/me");
  return data;
};

export const adminCreateReview = async (payload) => {
  const { data } = await api.post("/admin/reviews", payload);
  await refreshSite();
  return data;
};

// a batch of saves passes refresh: false and updates the site once at the end, to stay inside Cloudflare's daily writes
export const adminUpdateReview = async (slug, payload, { refresh = true } = {}) => {
  const { data } = await api.put(`/admin/reviews/${slug}`, payload);
  if (refresh) await refreshSite();
  return data;
};

export const adminDeleteReview = async (slug) => {
  const { data } = await api.delete(`/admin/reviews/${slug}`);
  await refreshSite();
  return data;
};

export const adminSearchIgdb = async (q) => {
  const { data } = await api.get("/admin/igdb/search", { params: { q } });
  return data;
};

export const adminFetchIgdbGame = async (id) => {
  const { data } = await api.get(`/admin/igdb/games/${id}`);
  return data;
};

export const adminFetchHome = async () => {
  const { data } = await api.get("/admin/home");
  return data;
};

export const adminSaveHome = async (payload) => {
  const { data } = await api.put("/admin/home", payload);
  await refreshSite();
  return data;
};

export const adminFetchYearInGaming = async (year) => {
  const { data } = await api.get(`/admin/year-in-gaming/${year}`);
  return data;
};

export const adminSaveYearInGaming = async (year, payload) => {
  const { data } = await api.put(`/admin/year-in-gaming/${year}`, payload);
  await refreshSite(year);
  return data;
};
