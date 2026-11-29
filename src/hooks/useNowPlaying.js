import { useEffect, useState } from "react";
import { fetchNowPlaying } from "../lib/api";

// the header asks on every page, so one answer is shared for a minute rather than fetched each time
const FRESH_FOR = 60000;
let asked = null;
let askedAt = 0;
const ask = () => {
  if (!asked || Date.now() - askedAt > FRESH_FOR) {
    askedAt = Date.now();
    asked = fetchNowPlaying().then((data) => (data?.title ? data : null)).catch(() => null);
  }
  return asked;
};

export function useNowPlaying() {
  const [nowPlaying, setNowPlaying] = useState(null);

  useEffect(() => {
    let mounted = true;
    ask().then((data) => { if (mounted) setNowPlaying(data); });
    return () => { mounted = false; };
  }, []);

  return nowPlaying;
}
