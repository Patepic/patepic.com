const API = "https://api.patepic.com/api";
const SITE = "https://patepic.com";
const REVIEW_PATH = /^\/reviews\/([^/]+)\/?$/;
const ADMIN_PAGE = /^\/admin(\/[^.]*)?$/;
const API_REVIEW = /^\/api\/reviews\/([^/]+)$/;
const API_YEAR = /^\/api\/year-in-gaming\/(\d{4})$/;
const API_OG = /^\/api\/og\/([^/]+)\.png$/;

// Year in Gaming starts here, as on the backend
const FIRST_YEAR = 2026;
const TWITCH_HANDLE = "Patepic";
// a refresh renders at most this many share images, to stay inside a worker's subrequest limit; the rest are made when first shared
const OG_PER_REFRESH = 15;
// bump when the share image's design changes, so every saved one is made again
const OG_DESIGN = 2;
const shareVersion = (review) => `${OG_DESIGN}:${review.updated_at || ""}`;

const STATIC_PAGES = ["/", "/reviews", "/tier-list", "/awards", "/year-in-gaming", "/guidelines", "/about", "/contact"];

// each page's own title and description, so search engines and link previews don't see every page as the home page
const PAGE_META = {
  "/reviews": ["Reviews", "Every game Patepic has finished, reviewed in full and collected as a card."],
  "/tier-list": ["Tier List", "Every game Patepic has reviewed, sorted into tiers from Favorite down to F."],
  "/awards": ["Awards", "The awards Patepic hands out each year, with a note on why each game earned its badge."],
  "/year-in-gaming": ["Year in Gaming", "Patepic's year in games: game of the year, the runners-up and the year in numbers."],
  "/guidelines": ["Guidelines", "How Patepic plays, scores and tiers every game before it gets a review."],
  "/about": ["About", "Who Patepic is: the VTuber and streamer behind the reviews."],
  "/contact": ["Contact", "Get in touch with Patepic about review requests, sponsorships or collaborations."],
  "/credits": ["Credits", "The art, fonts and tools behind patepic.com."],
};

const xmlEscape = (value) => String(value).replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]);

const json = (data, { status = 200, maxAge = 60 } = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store" },
  });

/*
 * Visitors read a saved copy of the site's data kept in Cloudflare KV, so pages load even while the API on Render is
 * asleep. The copy is updated when the admin saves something, and once a day by the cron trigger, which also keeps the
 * database from pausing. Only the admin, the contact form and a brand new share image ever wake the API.
 */

async function fromApi(path, init) {
  const res = await fetch(`${API}${path}`, init);
  if (!res.ok) throw Object.assign(new Error(`${path}: HTTP ${res.status}`), { status: res.status });
  return res;
}

const loadReviews = async () => (await fromApi("/reviews")).json();
const yearKey = (year) => `year-in-gaming:${year}`;
const loadYear = async (year) => (await fromApi(`/year-in-gaming/${year}`)).json();
const isYear = (year) => year >= FIRST_YEAR && year <= new Date().getUTCFullYear();

/** The saved copy under `key`, made from the API the first time it's asked for. */
async function saved(env, key, load) {
  const copy = await env.SNAPSHOT.get(key, "json");
  if (copy !== null) return copy;
  const fresh = await load();
  await env.SNAPSHOT.put(key, JSON.stringify(fresh));
  return fresh;
}

const getReviews = (env) => saved(env, "reviews", loadReviews);

const findReview = (reviews, slug) => reviews.find((r) => r.slug === slug) || reviews.find((r) => r.old_slugs?.includes(slug));

/** Share images are saved too, tagged with the review's last edit so an edited review gets a new one. */
async function saveShareImage(env, slug, version) {
  const res = await fromApi(`/og/${encodeURIComponent(slug)}.png`);
  const png = await res.arrayBuffer();
  await env.SNAPSHOT.put(`og:${slug}`, png, { metadata: { v: version } });
  return png;
}

const loadHome = async () => (await fromApi("/home")).json();

/** Updates the saved copy from the API: the reviews, Home's currently playing and schedule, and the given Year in Gaming years. */
async function refresh(env, years) {
  const reviews = await loadReviews();
  await env.SNAPSHOT.put("reviews", JSON.stringify(reviews));
  await env.SNAPSHOT.put("home", JSON.stringify(await loadHome()));
  for (const year of years.filter(isYear)) await env.SNAPSHOT.put(yearKey(year), JSON.stringify(await loadYear(year)));
  return reviews;
}

async function refreshShareImages(env, reviews) {
  const stored = new Map((await env.SNAPSHOT.list({ prefix: "og:" })).keys.map((k) => [k.name.slice(3), k.metadata?.v]));
  const live = new Set(reviews.map((r) => r.slug));
  const stale = reviews.filter((r) => r.slug && stored.get(r.slug) !== shareVersion(r)).slice(0, OG_PER_REFRESH);
  for (const r of stale) {
    try {
      await saveShareImage(env, r.slug, shareVersion(r));
    } catch {
      // made later, when the review is first shared
    }
  }
  for (const slug of stored.keys()) if (!live.has(slug)) await env.SNAPSHOT.delete(`og:${slug}`);
}

/** The admin calls this after every save; it only runs for a signed-in admin. */
async function adminRefresh(request, env, ctx) {
  const { year } = await request.json().catch(() => ({}));
  const thisYear = Number(year) || new Date().getUTCFullYear();
  let reviews;
  try {
    const me = await fetch(`${API}/auth/me`, { headers: { Authorization: request.headers.get("Authorization") || "" } });
    if (!me.ok) return json({ detail: "Not signed in" }, { status: 401, maxAge: 0 });
    // a year's page holds next year's goals, which also show on next year's page (and Home) once that year starts
    reviews = await refresh(env, [thisYear, thisYear + 1]);
  } catch {
    return json({ detail: "Couldn't reach the API to update the site" }, { status: 502, maxAge: 0 });
  }
  // share images take a while to render, so they're made after the admin has its answer
  ctx.waitUntil(refreshShareImages(env, reviews));
  return json({ ok: true, reviews: reviews.length }, { maxAge: 0 });
}

async function reviewList(env) {
  try {
    return json(await getReviews(env));
  } catch {
    return json({ detail: "Couldn't load the reviews" }, { status: 502, maxAge: 0 });
  }
}

async function reviewDetail(env, slug) {
  try {
    const review = findReview(await getReviews(env), slug);
    return review ? json(review) : json({ detail: "Review not found" }, { status: 404 });
  } catch {
    return json({ detail: "Couldn't load the review" }, { status: 502, maxAge: 0 });
  }
}

async function home(env) {
  try {
    return json(await saved(env, "home", loadHome));
  } catch {
    return json({ playing: null, schedule: [] }, { maxAge: 0 });
  }
}

async function yearInGaming(env, year) {
  if (!isYear(year)) return json({ detail: "Year not found" }, { status: 404 });
  try {
    return json(await saved(env, yearKey(year), () => loadYear(year)));
  } catch (e) {
    return json({ detail: "Couldn't load the year" }, { status: e.status === 404 ? 404 : 502, maxAge: 0 });
  }
}

async function shareImage(env, slug) {
  const review = findReview(await getReviews(env).catch(() => []), slug);
  if (!review) return new Response("Not found", { status: 404 });
  slug = review.slug;
  const version = shareVersion(review);
  const { value, metadata } = await env.SNAPSHOT.getWithMetadata(`og:${slug}`, "arrayBuffer");
  let png = value && metadata?.v === version ? value : null;
  if (!png) png = await saveShareImage(env, slug, version).catch(() => value);
  if (!png) return new Response("Not found", { status: 404 });
  return new Response(png, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
}

/* The "Live now" strip asks Twitch directly, so it never waits on the API. Without the Twitch secrets it just shows nothing. */

async function twitchToken(env) {
  const cached = await env.SNAPSHOT.get("twitch-token");
  if (cached) return cached;
  const res = await fetch(
    `https://id.twitch.tv/oauth2/token?client_id=${env.TWITCH_CLIENT_ID}&client_secret=${env.TWITCH_CLIENT_SECRET}&grant_type=client_credentials`,
    { method: "POST" },
  );
  if (!res.ok) return null;
  const { access_token: token, expires_in: expiresIn } = await res.json();
  await env.SNAPSHOT.put("twitch-token", token, { expirationTtl: Math.max(60, (expiresIn || 0) - 300) });
  return token;
}

const twitch = async (env, token, path) => {
  const res = await fetch(`https://api.twitch.tv/helix/${path}`, { headers: { "Client-Id": env.TWITCH_CLIENT_ID, Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Twitch ${path}: HTTP ${res.status}`);
  return (await res.json()).data || [];
};

// streams in these categories aren't a game, so the strip stays hidden
const NON_GAME_CATEGORIES = new Set(["just chatting"]);

async function playingGame(env) {
  if (!env.TWITCH_CLIENT_ID || !env.TWITCH_CLIENT_SECRET) return null;
  const token = await twitchToken(env);
  if (!token) return null;
  const [stream] = await twitch(env, token, `streams?user_login=${TWITCH_HANDLE}`);
  if (!stream?.game_id || NON_GAME_CATEGORIES.has((stream.game_name || "").trim().toLowerCase())) return null;
  const game = await saved(env, `twitch-game:${stream.game_id}`, async () => (await twitch(env, token, `games?id=${stream.game_id}`))[0] || {});
  if (!game.igdb_id) return null;
  const cover = (game.box_art_url || "").replace("{width}", "600").replace("{height}", "800");
  return { title: game.name || stream.game_name, cover_url: cover, note: "Live on Twitch now" };
}

async function nowPlaying(env, ctx) {
  // one Twitch check a minute per Cloudflare location, however many people are on the page
  const key = new Request(`${SITE}/api/now-playing`);
  const hit = await caches.default.match(key);
  if (hit) return hit;
  const res = json(await playingGame(env).catch(() => null));
  ctx.waitUntil(caches.default.put(key, res.clone()));
  return res;
}

async function sitemap(env) {
  const reviews = await getReviews(env).catch(() => []);
  const urls = [
    ...STATIC_PAGES.map((path) => `  <url><loc>${SITE}${path}</loc></url>`),
    ...reviews
      .filter((r) => r.slug)
      .map((r) => {
        const lastmod = (r.updated_at || r.created_at || "").slice(0, 10);
        return `  <url><loc>${SITE}/reviews/${xmlEscape(encodeURIComponent(r.slug))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
      }),
  ];
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}

// the newest reviews as an RSS feed, for anyone who follows sites in a feed reader
const FEED_SIZE = 30;

async function feed(env) {
  const reviews = (await getReviews(env).catch(() => []))
    .filter((r) => r.slug && r.created_at)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, FEED_SIZE);
  const items = reviews.map((r) => {
    const url = `${SITE}/reviews/${encodeURIComponent(r.slug)}`;
    const title = `${r.title} review${r.rating ? ` · ${r.rating}/10` : ""}`;
    return [
      "    <item>",
      `      <title>${xmlEscape(title)}</title>`,
      `      <link>${xmlEscape(url)}</link>`,
      `      <guid isPermaLink="true">${xmlEscape(url)}</guid>`,
      `      <pubDate>${new Date(r.created_at).toUTCString()}</pubDate>`,
      r.summary ? `      <description>${xmlEscape(r.summary)}</description>` : "",
      "    </item>",
    ].filter(Boolean).join("\n");
  });
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>Patepic Reviews</title>",
    `    <link>${SITE}/reviews</link>`,
    "    <description>Game reviews from Patepic, a VTuber. Every score comes from a finished playthrough.</description>",
    "    <language>en</language>",
    `    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />`,
    reviews[0] ? `    <lastBuildDate>${new Date(reviews[0].created_at).toUTCString()}</lastBuildDate>` : "",
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].filter(Boolean).join("\n");
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}

const setContent = (value) => ({ element: (el) => el.setAttribute("content", value) });

/** The review as structured data, so search results can show its score under the link. */
function reviewData(review, url, description, image) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Review",
    url,
    name: `${review.title} review`,
    reviewBody: description,
    image,
    author: { "@type": "Person", name: "Patepic", url: SITE },
    publisher: { "@type": "Organization", name: "Patepic", url: SITE },
    datePublished: review.created_at,
    dateModified: review.updated_at || review.created_at,
    itemReviewed: { "@type": "VideoGame", name: review.title, ...(review.platform && { gamePlatform: review.platform }) },
  };
  if (Number(review.rating)) data.reviewRating = { "@type": "Rating", ratingValue: Number(review.rating), bestRating: 10, worstRating: 1 };
  // a "<" in a title or summary can't close the script early
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

async function withReviewMeta(request, env, slug) {
  const page = await env.ASSETS.fetch(request);
  if (!page.ok || !(page.headers.get("content-type") || "").includes("text/html")) return page;

  const review = findReview(await getReviews(env).catch(() => []), slug);
  if (!review) return page;

  const url = `${SITE}/reviews/${review.slug}`;
  // a link from before the review was renamed goes on to its new address
  if (review.slug !== slug) return Response.redirect(url, 301);
  const title = `${review.title} Review${review.rating ? ` · ${review.rating}/10` : ""} | Patepic`;
  const description = review.summary || `Patepic's review of ${review.title}.`;
  const image = `${SITE}/api/og/${encodeURIComponent(review.slug)}.png?v=${encodeURIComponent(shareVersion(review))}`;

  return new HTMLRewriter()
    .on("title", { element: (el) => el.setInnerContent(title) })
    .on('link[rel="canonical"]', { element: (el) => el.setAttribute("href", url) })
    .on('meta[name="description"]', setContent(description))
    .on('meta[property="og:type"]', setContent("article"))
    .on('meta[property="og:title"]', setContent(title))
    .on('meta[property="og:description"]', setContent(description))
    .on('meta[property="og:url"]', setContent(url))
    .on('meta[property="og:image"]', setContent(image))
    .on('meta[name="twitter:card"]', setContent("summary_large_image"))
    .on('meta[name="twitter:title"]', setContent(title))
    .on('meta[name="twitter:description"]', setContent(description))
    .on('meta[name="twitter:image"]', setContent(image))
    .on("head", { element: (el) => el.append(reviewData(review, url, description, image), { html: true }) })
    .transform(page);
}

async function withPageMeta(request, env, path) {
  const page = await env.ASSETS.fetch(request);
  if (!page.ok || !(page.headers.get("content-type") || "").includes("text/html")) return page;
  const [name, description] = PAGE_META[path];
  const title = `${name} | Patepic`;
  const url = `${SITE}${path}`;
  return new HTMLRewriter()
    .on("title", { element: (el) => el.setInnerContent(title) })
    .on('link[rel="canonical"]', { element: (el) => el.setAttribute("href", url) })
    .on('meta[name="description"]', setContent(description))
    .on('meta[property="og:title"]', setContent(title))
    .on('meta[property="og:description"]', setContent(description))
    .on('meta[property="og:url"]', setContent(url))
    .on('meta[name="twitter:title"]', setContent(title))
    .on('meta[name="twitter:description"]', setContent(description))
    .transform(page);
}

async function api(request, env, ctx, pathname) {
  if (request.method === "POST" && pathname === "/api/refresh") return adminRefresh(request, env, ctx);
  if (request.method !== "GET") return json({ detail: "Not found" }, { status: 404, maxAge: 0 });
  if (pathname === "/api/reviews") return reviewList(env);
  if (pathname === "/api/now-playing") return nowPlaying(env, ctx);
  if (pathname === "/api/home") return home(env);
  let match = pathname.match(API_REVIEW);
  if (match) return reviewDetail(env, decodeURIComponent(match[1]));
  match = pathname.match(API_YEAR);
  if (match) return yearInGaming(env, Number(match[1]));
  match = pathname.match(API_OG);
  if (match) return shareImage(env, decodeURIComponent(match[1]));
  return json({ detail: "Not found" }, { status: 404, maxAge: 0 });
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/api/")) return api(request, env, ctx, pathname);
    if (request.method === "GET" && pathname === "/sitemap.xml") return sitemap(env);
    if (request.method === "GET" && pathname === "/rss.xml") return feed(env);
    if (request.method === "GET" && ADMIN_PAGE.test(pathname)) {
      return env.ASSETS.fetch(new Request(new URL("/admin/", request.url), request));
    }
    const match = pathname.match(REVIEW_PATH);
    if (request.method === "GET" && match) return withReviewMeta(request, env, decodeURIComponent(match[1]));
    const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
    if (request.method === "GET" && PAGE_META[path]) return withPageMeta(request, env, path);
    return env.ASSETS.fetch(request);
  },

  // once a day: catch anything the admin refresh missed, and keep the database awake
  async scheduled(event, env, ctx) {
    const year = new Date().getUTCFullYear();
    ctx.waitUntil(refresh(env, [year, year - 1]).then((reviews) => refreshShareImages(env, reviews)));
  },
};
