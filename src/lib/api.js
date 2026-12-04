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

/**
 * A small client for one base URL: each call returns the response's JSON. A failed call throws an error with the HTTP
 * `status` and the API's `detail`, or `network` set when the API couldn't be reached at all.
 */
export const client = (base, headers = () => ({})) => {
  const call = async (method, path, { body, params } = {}) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    let res;
    try {
      res = await fetch(`${base}${path}${query}`, {
        method,
        headers: { ...(body && { "Content-Type": "application/json" }), ...headers() },
        body: body && JSON.stringify(body),
      });
    } catch {
      throw Object.assign(new Error("Network error"), { network: true });
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status, detail: data?.detail });
    return data;
  };
  return {
    get: (path, params) => call("GET", path, { params }),
    post: (path, body) => call("POST", path, { body }),
    put: (path, body) => call("PUT", path, { body }),
    delete: (path) => call("DELETE", path),
  };
};

const api = client(API_BASE);

// on the live site, what visitors read comes from patepic.com's worker, which serves a saved copy, so pages load even
// while the API is asleep; the admin and the contact form still talk to the API itself
export const ON_SITE = window.location.hostname.endsWith("patepic.com");
const site = client(ON_SITE ? "/api" : API_BASE);

export const fetchReviews = () => site.get("/reviews");

export const fetchReview = (slug) => site.get(`/reviews/${slug}`);

export const fetchNowPlaying = async () => (await site.get("/now-playing")) || null;

export const fetchHome = () => site.get("/home");

export const fetchYearInGaming = (year) => site.get(`/year-in-gaming/${year}`);

export const sendContact = (payload) => api.post("/contact", payload);

export const errorMessage = (err) => {
  if (err?.network) {
    return `Cannot reach the API at ${API_BASE}. Check the live backend URL and CORS settings.`;
  }
  const detail = err?.detail;
  if (!detail) return err?.message || "Something went wrong";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d) => (d && typeof d.msg === "string" ? d.msg : JSON.stringify(d)))
      .join(" ");
  }
  return String(detail);
};
