import { startTransition, useEffect, useState } from "react";
import { fetchReviews } from "../lib/api";
import { withCollectorNumbers } from "../lib/year";

// one request per visit: every page shares the same list instead of fetching it again on each navigation
let cached = null;
const loadReviews = () => {
  cached ??= fetchReviews()
    .then((data) => withCollectorNumbers(Array.isArray(data) ? data : (data?.items ?? data?.reviews ?? [])))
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
