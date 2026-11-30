import { Outlet, NavLink, Link } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { DesktopOnly } from "./DesktopOnly";
import { Footer } from "../components/shell";

const tab = ({ isActive }) => `tab${isActive ? " is-on" : ""}`;

/** The admin's own frame: same paper look, tabs and footer as the site, but calm, with no petals or flip-ins. */
export function AdminLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="admin min-h-screen flex flex-col">
      <header className="banner is-slim">
        <div className="bar">
          <Link to="/admin" className="logo logo-type">PATEPIC <small>Admin</small></Link>
        </div>
      </header>
      <main className="flex-1">
        <div className="page">
          {/* the same binder tabs as the site; the two actions sit at the far end */}
          {user && (
            <nav className="tabs" aria-label="Admin">
              <NavLink to="/admin" end className={tab}>Reviews</NavLink>
              <NavLink to="/admin/year-in-gaming" className={tab}>Year in Gaming</NavLink>
              <NavLink to="/admin/home" className={tab}>Home</NavLink>
              <a href="/" target="_blank" rel="noopener noreferrer" className="tab is-action">View site ↗</a>
              <button type="button" onClick={logout} className="tab">Log out</button>
            </nav>
          )}
          <div className="sheet">
            <DesktopOnly><Outlet /></DesktopOnly>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
