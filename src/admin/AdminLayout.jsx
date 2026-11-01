import { Outlet, NavLink, Link } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { DesktopOnly } from "./DesktopOnly";
import { Footer } from "../components/v3/shell";

/** The admin's own frame: same paper look and footer as the site, but calm, with no petals or flip-ins. */
export function AdminLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="v3-admin min-h-screen flex flex-col">
      <header className="v3-banner is-slim">
        <nav className="v3-sbar" aria-label="Admin">
          <Link to="/admin" className="v3-mini-logo logo-type">PATEPIC <small>ADMIN</small></Link>
          {user && (
            <div className="v3-btns">
              <NavLink to="/admin" end className={({ isActive }) => `v3-navbtn c2${isActive ? " is-on" : ""}`}>Reviews</NavLink>
              <NavLink to="/admin/year-in-gaming" className={({ isActive }) => `v3-navbtn c5${isActive ? " is-on" : ""}`}>Year in Gaming</NavLink>
              <a href="/" target="_blank" rel="noopener noreferrer" className="v3-navbtn c3">View site ↗</a>
              <button type="button" onClick={logout} className="v3-navbtn c1" data-testid="admin-logout">Log out</button>
            </div>
          )}
        </nav>
      </header>
      <main className="flex-1">
        <div className="v3-page">
          <div className="v3-sheet">
            <DesktopOnly><Outlet /></DesktopOnly>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
