import { flushSync } from "react-dom";
import { heroArt } from "./igdb";
import { getTier, getTierColor } from "./tier";

/*
 * Opening a review grows its card into the review's header art, and the back button shrinks it back into the card.
 * Browsers without view transitions and visitors who turn motion off just change page.
 */

const canAnimate = () => !!document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// the solid tile the card becomes while it travels, so two different pictures never blend into each other
const setTile = (color) => document.documentElement.style.setProperty("--vt-tile", color);

// the card's New sticker sits outside the part that moves, so it's hidden until the card has landed
const nameOnly = (el) => {
  document.querySelectorAll(".vt-art").forEach((other) => other.classList.remove("vt-art"));
  el?.classList.add("vt-art");
  el?.closest(".vcard")?.classList.add("is-moving");
};
const landed = () => {
  document.querySelectorAll(".vcard.is-moving").forEach((card) => card.classList.remove("is-moving"));
  document.documentElement.classList.remove("is-growing");
};

// while the card grows, its shadow travels with it; the header's own shadow waits until it has landed
const growing = () => document.documentElement.classList.add("is-growing");

const later = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** What `find` returns once it's on the page, or null after `ms`. */
async function waitFor(find, ms) {
  for (let waited = 0; waited <= ms; waited += 10) {
    const found = find();
    if (found) return found;
    await later(10);
  }
  return null;
}

/** Starts loading the review's header art, so it's ready by the time the card is clicked. */
const preloaded = new Map();
export function preloadHero(review) {
  const src = heroArt(review, "1080p");
  if (!src || preloaded.has(src)) return preloaded.get(src);
  const img = new Image();
  img.src = src;
  const ready = img.decode().catch(() => {});
  preloaded.set(src, ready);
  return ready;
}

export function openFromCard(e, review, navigate) {
  if (!canAnimate() || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const face = e.currentTarget;
  // the grow starts straight away; header art that's still loading fades in when it arrives
  preloadHero(review);
  // remembered on this page's history entry, so the back button can return to the same spot
  window.history.replaceState({ ...window.history.state, cardScroll: window.scrollY }, "");
  face.style.transition = "none";
  nameOnly(face);
  setTile(tileColor(review));
  growing();
  document.startViewTransition(async () => {
    flushSync(() => navigate(`/reviews/${review.slug}`, { state: { review, from: window.location.pathname } }));
    await reviewShown(review.slug);
  }).finished.finally(landed);
}

const tileColor = (review) => getTierColor(getTier(review.rating, review));

// the page's own entrance animations (the banner, cards flipping in) would replay under the transition, so they skip to the end
const skipIntros = () => document.getAnimations().forEach((a) => {
  if (a instanceof CSSAnimation && a.effect?.getTiming().iterations !== Infinity) a.finish();
});

// the router renders a moment later, so the picture of the review waits until its header is there
async function reviewShown(slug) {
  await waitFor(() => document.querySelector(`.review-hero-frame[data-slug="${CSS.escape(slug)}"]`), 400);
  window.scrollTo(0, 0);
  skipIntros();
}

const onScreen = (el) => {
  const box = el.getBoundingClientRect();
  return box.bottom > 0 && box.top < window.innerHeight;
};

const findCard = (slug) => [...document.querySelectorAll("a.vcard-face")].find((a) => a.getAttribute("href") === `/reviews/${slug}`);

let replaying = false;

/**
 * Catches the back and forward buttons before the router sees them, takes the picture of the page, then lets the router
 * move: back shrinks the review's art into its card, forward grows the card into the review again. It has to be added
 * before the app starts, so it runs ahead of the router's own listener.
 */
export function animateBackToCards() {
  // the browser would put the list's scroll position on the review before the picture is taken; the site scrolls itself
  window.history.scrollRestoration = "manual";
  window.addEventListener("popstate", (e) => {
    if (replaying || !canAnimate()) return;
    const hero = document.querySelector(".review-hero-frame.vt-art");
    const scroll = e.state?.cardScroll;
    const back = hero && typeof scroll === "number";
    // React Router keeps a page's state under `usr`; a review opened from a card has that review there
    const ahead = !back && e.state?.usr?.review;
    const card = ahead && findCard(ahead.slug);
    if (!back && !(card && onScreen(card))) return;
    e.stopImmediatePropagation();
    if (back) {
      setTile(getComputedStyle(hero).getPropertyValue("--tier"));
    } else {
      setTile(tileColor(ahead));
      nameOnly(card);
    }
    growing();
    document.startViewTransition(async () => {
      replaying = true;
      window.dispatchEvent(new PopStateEvent("popstate", { state: e.state }));
      replaying = false;
      if (!back) {
        await reviewShown(ahead.slug);
        return;
      }
      const found = await waitFor(() => findCard(hero.dataset.slug), 600);
      // after the page's own jump to the top
      await later(0);
      window.scrollTo(0, scroll);
      skipIntros();
      nameOnly(found);
    }).finished.finally(landed);
  });
}
