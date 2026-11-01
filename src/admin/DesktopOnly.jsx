import { useEffect, useState } from "react";
import { Monitor } from "lucide-react";

// tablets get the admin (an iPad mini is 744 wide in portrait); phones get the message
const MIN_WIDTH = 700;
const MIN_HEIGHT = 480;

export function DesktopOnly({ children }) {
  const query = `(min-width: ${MIN_WIDTH}px) and (min-height: ${MIN_HEIGHT}px)`;
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.(query)?.matches === true
  );

  // Once the admin UI has mounted, keep it mounted (just hidden) if the window
  // shrinks, so resizing never throws away an unsaved form.
  const [hasMounted, setHasMounted] = useState(isDesktop);
  if (isDesktop && !hasMounted) setHasMounted(true);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);

  if (isDesktop) return <div className="contents">{children}</div>;

  return (
    <>
    {hasMounted && <div className="hidden">{children}</div>}
    <div data-testid="desktop-only-guard" className="v3-admin-panel v3-admin-narrow text-center">
      <Monitor className="w-10 h-10 mx-auto mb-3" aria-hidden="true" />
      <h1 className="v3-h logo-type">Bigger screen required</h1>
      <p className="font-bold">The admin area isn't built for phones. Please open it on a tablet or computer.</p>
    </div>
    </>
  );
}
