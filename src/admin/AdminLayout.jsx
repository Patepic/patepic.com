import { Outlet, NavLink, Link } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { DesktopOnly } from "./DesktopOnly";
import { Footer } from "../components/v3/shell";

const tab = ({ isActive }) => `v3-tab${isActive ? " is-on" : ""}`;

/** The admin's own frame: same paper look, tabs and footer as the site, but calm, with no petals or flip-ins. */
export function AdminLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="v3-admin min-h-screen flex flex-col">
      <header className="v3-banner is-slim">
        <div className="v3-bar">
          <Link to="/admin" className="v3-logo logo-type">PATEPIC <small>Admin</small></Link>
        </div>
      </header>
      <main className="flex-1">
        <div className="v3-page">
          {/* the same binder tabs as the site; the two actions sit at the far end */}
          {user && (
            <nav className="v3-tabs" aria-label="Admin">
              <NavLink to="/admin" end className={tab}>Reviews</NavLink>
              <NavLink to="/admin/year-in-gaming" className={tab}>Year in Gaming</NavLink>
              <a href="/" target="_blank" rel="noopener noreferrer" className="v3-tab is-action">View site ↗</a>
              <button type="button" onClick={logout} className="v3-tab" data-testid="admin-logout">Log out</button>
            </nav>
          )}
          <div className="v3-sheet">
            <DesktopOnly><Outlet /></DesktopOnly>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
