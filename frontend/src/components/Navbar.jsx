import { useAuth } from '../context/AuthContext';
import '../styles/sidebar.css';

export default function Navbar({ setMobileOpen }) {
  const { user, university } = useAuth();

  return (
    <header className="navbar">
      <button className="menu-btn" onClick={() => setMobileOpen(prev => !prev)}>
        <span></span><span></span><span></span>
      </button>
      <div className="navbar-title">
        <span className="navbar-uni">{university?.name}</span>
      </div>
      <div className="navbar-user">
        <div className="navbar-avatar">{user?.name?.charAt(0).toUpperCase()}</div>
        <span className="navbar-name">{user?.name}</span>
      </div>
    </header>
  );
}