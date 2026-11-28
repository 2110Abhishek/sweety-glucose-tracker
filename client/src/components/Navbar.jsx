import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="menu-toggle"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          Menu
        </button>
        <Link to="/dashboard" className="navbar-brand">
          <span className="brand-dot" aria-hidden="true">
            S
          </span>
          <span>Sweety</span>
        </Link>
      </div>

      <div className="navbar-right">
        {user && <span className="user-pill">{user.name}</span>}
        <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>
          Log out
        </button>
      </div>
    </header>
  );
}

