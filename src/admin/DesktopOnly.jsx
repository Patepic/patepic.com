import { Monitor } from "lucide-react";

// goes by the device's screen, not the window, so a small desktop window still gets the admin; phones are under
// 500 on their short side, and tablets (an iPad mini is 744) are over
const MIN_SCREEN_SIDE = 600;

export function DesktopOnly({ children }) {
  if (Math.min(window.screen.width, window.screen.height) >= MIN_SCREEN_SIDE) return children;

  return (
    <div className="admin-panel admin-narrow text-center">
      <Monitor className="w-10 h-10 mx-auto mb-3" aria-hidden="true" />
      <h1 className="h logo-type">Bigger screen required</h1>
      <p className="font-bold">The admin area isn't built for phones. Please open it on a tablet or computer.</p>
    </div>
  );
}
