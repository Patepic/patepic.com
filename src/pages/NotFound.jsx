import { ELEMENTS } from "../lib/elements";
import { VCardFace } from "../components/ReviewCard";
import { TextBox, PaperButton } from "../components/paper";
import { usePageTitle } from "../hooks/usePageTitle";

/** The 404 as a record nobody pressed: the same sleeve as a review, with no cover and nothing on it. */
const MissingRecord = () => (
  <div className="pc-wrap vcard missing-record flipin d2" aria-hidden="true">
    <span className="vcard-face">
      <VCardFace
        element={ELEMENTS.glitch}
        score="?"
        title="Missing Record"
        body="This record was never pressed."
        tracks={[["Status", "404"], ["Pros / Cons", "0 / 0"]]}
        verdict={["?", "Not found"]}
        year={new Date().getFullYear()}
      >
        <span className="missing-art logo-type">404</span>
      </VCardFace>
    </span>
  </div>
);

export default function NotFound() {
  usePageTitle("Page not found");
  return (
    <div className="notfound">
      <MissingRecord />
      <h1 className="h logo-type notfound-title flipin d3">Game over. Continue?</h1>
      <TextBox className="notfound-box flipin d4">
        This page doesn't exist, or it moved. Pick up where you left off below.
      </TextBox>
      <div className="btnrow flipin d5">
        <PaperButton to="/">Back to home</PaperButton>
      </div>
    </div>
  );
}
