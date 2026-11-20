import { useState } from "react";
import { creator } from "../data/creator";
import { ELEMENTS } from "../lib/elements";
import { CardBack, VCardFace } from "../components/ReviewCard";
import { PackOpener } from "../components/PackOpener";
import { useReviews } from "../hooks/useReviews";
import { SectionHeading, TextBox, PaperButton } from "../components/paper";
import { usePageTitle } from "../hooks/usePageTitle";

/** The 404 as a card that isn't in the set: face down until it's turned over, then a Glitch card with a big question mark for art. */
function MissingCard() {
  const [flipped, setFlipped] = useState(false);
  const toggle = () => setFlipped((f) => !f);
  return (
    <div className="pc-wrap vcard creator-card missing-card flipin d2">
      <div
        className={`creator-flipper${flipped ? " is-flipped" : ""}`}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={flipped ? "Turn the missing card face down" : "Turn over the missing card"}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
      >
        <div className="vcard-face creator-side" aria-hidden={flipped}>
          <CardBack name={creator.name} sub="Missing card" tap="Click to turn over" />
        </div>
        <div className="vcard-face creator-side creator-back" aria-hidden={!flipped}>
          <VCardFace
            element={ELEMENTS.glitch}
            score="?"
            title="Missing Card"
            stats="404"
            body="This card was never printed."
            pills={["Pros: 0", "Cons: 0"]}
            year={new Date().getFullYear()}
            plate="404 · Not found"
          />
          <span className="missing-art logo-type" aria-hidden="true">404</span>
        </div>
      </div>
    </div>
  );
}

export default function NotFound() {
  usePageTitle("Page not found");
  const { reviews, loading } = useReviews();
  return (
    <div className="notfound">
      <MissingCard />
      <SectionHeading as="h1" className="notfound-title flipin d3">Game over. Continue?</SectionHeading>
      <TextBox className="notfound-box flipin d4">
        This page doesn't exist, or it moved. Pick up where you left off below.
      </TextBox>
      <div className="btnrow flipin d5">
        <PaperButton to="/">Back to home</PaperButton>
        <PackOpener reviews={reviews}>
          {(open) => <PaperButton alt onClick={open} disabled={loading}>Open a pack</PaperButton>}
        </PackOpener>
      </div>
    </div>
  );
}
