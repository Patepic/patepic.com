import axios from "axios";

const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const PRODUCTION_BACKEND_URL = "https://api.patepic.com";

const trimTrailingSlash = (value) => value.replace(/\/+$/, "");

const getBackendUrl = () => {
  const runtimeUrl = window.__PATEPIC_CONFIG__?.BACKEND_URL?.trim();
  if (runtimeUrl) return trimTrailingSlash(runtimeUrl);

  const envUrl = import.meta.env.VITE_BACKEND_URL?.trim();
  if (envUrl) return trimTrailingSlash(envUrl);

  const isLocalPage = localHosts.has(window.location.hostname);
  return isLocalPage ? "http://localhost:8000" : PRODUCTION_BACKEND_URL;
};

const BACKEND = getBackendUrl();
export const API_BASE = `${BACKEND}/api`;

export const api = axios.create({ baseURL: API_BASE });

// on the live site, what visitors read comes from patepic.com's worker, which serves a saved copy, so pages load even
// while the API is asleep; the admin and the contact form still talk to the API itself
const ON_SITE = window.location.hostname.endsWith("patepic.com");
const site = axios.create({ baseURL: ON_SITE ? "/api" : API_BASE });

export const fetchReviews = async () => {
  const { data } = await site.get("/reviews");
  return data;
};

export const fetchReview = async (slug) => {
  const { data } = await site.get(`/reviews/${slug}`);
  return data;
};

export const fetchNowPlaying = async () => {
  const { data } = await site.get("/now-playing");
  return data || null;
};

export const fetchHome = async () => {
  const { data } = await site.get("/home");
  return data;
};

export const fetchYearInGaming = async (year) => {
  const { data } = await site.get(`/year-in-gaming/${year}`);
  return data;
};

export const sendContact = async (payload) => {
  const { data } = await api.post("/contact", payload);
  return data;
};

export const errorMessage = (err) => {
  if (err?.code === "ERR_NETWORK") {
    return `Cannot reach the API at ${API_BASE}. Check the live backend URL and CORS settings.`;
  }
  const detail = err?.response?.data?.detail;
  if (!detail) return err?.message || "Something went wrong";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d) => (d && typeof d.msg === "string" ? d.msg : JSON.stringify(d)))
      .join(" ");
  }
  return String(detail);
};
