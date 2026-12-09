import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { CheckSquare, BarChart3, Settings, Shield, Search, LogOut } from 'lucide-react';
import SystemBanner from '../components/SystemBanner';
import { useAuth } from '../context/AuthContext';

export default function AppLayout({ children }) {
  const { user, logout, searchQuery, setSearchQuery } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = (user?.name || user?.email || 'U')
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="app-shell">
      <SystemBanner />
      <header className="global-navbar">
        <div className="navbar-brand">
          <span>PulseWorks</span>
        </div>

        <div className="navbar-search">
          <Search size={15} className="navbar-search-icon" />
          <input
            type="search"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Global search"
          />
        </div>

        <div className="navbar-user">
          <div className="user-pill">
            <div className="avatar-circle" title={`${user?.email} (${user?.role})`}>
              {initials || 'U'}
            </div>
            <span>{user?.email}</span>
          </div>
          <button type="button" className="btn btn-secondary" onClick={handleLogout}>
            <LogOut size={15} />
            Log out
          </button>
        </div>
      </header>

      <div className="app-body">
        <aside className="left-sidebar" aria-label="Primary Navigation">
          <NavLink to="/tasks" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <CheckSquare size={17} />
            Tasks
          </NavLink>
          <NavLink
            to="/analytics"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <BarChart3 size={17} />
            Analytics
          </NavLink>
          <NavLink
            to="/settings"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Settings size={17} />
            Settings
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Shield size={17} />
              Admin
            </NavLink>
          )}
        </aside>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
