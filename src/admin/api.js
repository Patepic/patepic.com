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
const refreshSite = async (year) => {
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

export const adminUpdateReview = async (slug, payload) => {
  const { data } = await api.put(`/admin/reviews/${slug}`, payload);
  await refreshSite();
  return data;
};

export const adminDeleteReview = async (slug) => {
  const { data } = await api.delete(`/admin/reviews/${slug}`);
  await refreshSite();
  return data;
};

export const adminUploadImage = async (file, onProgress) => {
  const fd = new FormData();
  fd.append("file", file);
  const { data } = await api.post("/admin/upload", fd, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (e) => {
      if (onProgress && e.total)
        onProgress(Math.round((e.loaded / e.total) * 100));
    },
  });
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
