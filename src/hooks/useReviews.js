import { startTransition, useEffect, useState } from "react";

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

const API_BASE = `${getBackendUrl()}/api`;
// on the live site the list comes through patepic.com's worker, which caches it at the edge
const REVIEWS_URL = window.location.hostname.endsWith("patepic.com") ? "/api/reviews" : `${API_BASE}/reviews`;

// one request per visit: every page shares the same list instead of fetching it again on each navigation
let cached = null;
const loadReviews = () => {
  cached ??= fetch(REVIEWS_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => (Array.isArray(data) ? data : (data?.items ?? data?.reviews ?? [])))
    .catch((e) => {
      cached = null;
      throw e;
    });
  return cached;
};

export function useReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    loadReviews()
      .then((list) => {
        // a transition, so the page's skeleton paints first and a long list fills in after without holding up the click
        if (mounted) {
          startTransition(() => {
            setReviews(list);
            setLoading(false);
          });
        }
      })
      .catch((e) => {
        if (mounted) {
          setError(e);
          setLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  return { reviews, loading, error };
}
