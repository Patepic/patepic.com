import { memo, useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { creator } from "../data/creator";
import { ELEMENTS, ElementBadge } from "../lib/elements";
import { openPack } from "../lib/pack";
import { CardBack, ReviewCard } from "./ReviewCard";
import { PaperButton } from "./paper";

// how long the pack shakes, then how long it takes to tear before the cards come out
const SHAKE_MS = 650;
const TEAR_MS = 700;

/** A sealed booster pack. It looks the same whether or not it's a god pack: that stays a surprise until it tears. */
export const PackWrapper = ({ phase = "sealed" }) => (
  <span className={`pack is-${phase}`} aria-hidden="true">
    <span className="pack-top" />
    <span className="pack-seam" />
    <span className="pack-body">
      <span className="pack-name logo-type">{creator.name}</span>
      <ElementBadge element={ELEMENTS.sakura} className="pack-badge" />
      <span className="pack-label">Review Cards</span>
      <span className="pack-count">5 cards</span>
    </span>
  </span>
);

/** One dealt card: face down until it's clicked, then the review card, which links to the review. */
const PackSlot = memo(function PackSlot({ review, index, flipped, onFlip }) {
  const rare = parseFloat(review.rating) >= 9;
  return (
    <div className={`pack-slot${flipped ? " is-flipped" : ""}${rare ? " is-rare" : ""}`} style={{ "--i": index }}>
      <div className="pack-flip">
        <button type="button" className="pack-side pc-wrap vcard" onClick={() => onFlip(index)} inert={flipped} aria-label={`Turn over card ${index + 1}`}>
          <span className="vcard-face">
            <CardBack name={creator.name} sub="Review card" tap="Tap to flip" />
          </span>
        </button>
        <div className="pack-side is-front" inert={!flipped}>
          <ReviewCard review={review} />
        </div>
      </div>
    </div>
  );
});

/**
 * Opens a booster pack of review cards in a full-screen overlay.
 * `children` gets the function that opens it, so each page can bring its own button.
 */
export function PackOpener({ reviews, children }) {
  const dialog = useRef(null);
  const [pack, setPack] = useState(null);
  const [phase, setPhase] = useState("sealed");
  const [flipped, setFlipped] = useState(() => new Set());

  // how many cards are built so far: they're made one at a time while the pack shakes, so it never stalls
  const [built, setBuilt] = useState(0);

  const deal = useCallback(() => {
    setPack(openPack(reviews));
    setFlipped(new Set());
    setBuilt(0);
    setPhase("shake");
  }, [reviews]);

  useEffect(() => {
    if (!pack || built >= pack.cards.length) return undefined;
    const t = setTimeout(() => setBuilt((n) => n + 1), 60);
    return () => clearTimeout(t);
  }, [pack, built]);

  const open = useCallback(() => {
    if (!reviews.length) return;
    deal();
    dialog.current?.showModal();
  }, [reviews, deal]);

  const close = () => dialog.current?.close();

  // the shake, then the tear, then the cards
  useEffect(() => {
    if (phase !== "shake" && phase !== "tear") return undefined;
    const t = setTimeout(() => setPhase(phase === "shake" ? "tear" : "dealt"), phase === "shake" ? SHAKE_MS : TEAR_MS);
    return () => clearTimeout(t);
  }, [phase]);

  // the page behind stays put while the pack is open
  useEffect(() => {
    if (!pack) return undefined;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => { html.style.overflow = before; };
  }, [pack]);

  const flip = useCallback((i) => setFlipped((prev) => new Set(prev).add(i)), []);
  const done = pack && flipped.size === pack.cards.length;
  // a god pack only gives itself away once the pack tears
  const god = pack?.god && phase !== "shake";

  return (
    <>
      {children(open)}
      <dialog ref={dialog} className={`pack-dialog${god ? " is-god" : ""}`} aria-label="Booster pack" onClose={() => setPack(null)}>
        {pack && (
          <div className="pack-stage">
            <button type="button" className="pack-close" onClick={close} aria-label="Close the pack"><X aria-hidden="true" /></button>

            {phase !== "dealt" && (
              <button type="button" className="pack-opening" onClick={() => setPhase("dealt")} aria-label="Skip to the cards">
                <PackWrapper phase={phase} />
              </button>
            )}
            {god && done && <p className="pack-god logo-type">God pack!</p>}
            {/* built out of sight while the pack opens, then dealt */}
            <div className={`pack-deal${phase === "dealt" ? " is-dealt" : ""}`} inert={phase !== "dealt"}>
              {pack.cards.slice(0, built).map((review, i) => (
                <PackSlot key={review.slug} review={review} index={i} flipped={flipped.has(i)} onFlip={flip} />
              ))}
            </div>
            {phase === "dealt" && (
              <>
                <div className="pack-actions">
                  {done ? (
                    <>
                      <PaperButton onClick={deal}>Open another</PaperButton>
                      <PaperButton alt onClick={close}>Close</PaperButton>
                    </>
                  ) : (
                    <>
                      <span className="pack-hint">Tap each card to flip it</span>
                      <PaperButton alt className="is-small" onClick={() => setFlipped(new Set(pack.cards.map((_, i) => i)))}>Flip all</PaperButton>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
