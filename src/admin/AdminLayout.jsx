import { Outlet, NavLink, Link } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { DesktopOnly } from "./DesktopOnly";
import { Footer } from "../components/shell";

const navLink = ({ isActive }) => `topnav-link${isActive ? " is-on" : ""}`;

export function AdminLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="admin min-h-screen flex flex-col">
      <header className="banner is-slim">
        <div className="bar">
          <Link to="/admin" className="logo logo-type">PATEPIC <small>Admin</small></Link>
          {user && (
            <nav className="topnav" aria-label="Admin">
              <NavLink to="/admin" end className={navLink}>Reviews</NavLink>
              <NavLink to="/admin/year-in-gaming" className={navLink}>Year in Gaming</NavLink>
              <NavLink to="/admin/home" className={navLink}>Home</NavLink>
              <a href="/" target="_blank" rel="noopener noreferrer" className="topnav-link">View site ↗</a>
              <button type="button" onClick={logout} className="topnav-link">Log out</button>
            </nav>
          )}
        </div>
      </header>
      <main className="flex-1">
        <div className="page">
          <div className="sheet">
            <DesktopOnly><Outlet /></DesktopOnly>
          </div>
        </div>
      </main>
      <Footer slim />
    </div>
  );
}
