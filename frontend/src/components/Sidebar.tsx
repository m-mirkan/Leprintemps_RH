import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useState } from 'react';

const CalendarIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2"/>
    <path d="M16 2v4M8 2v4M3 10h18"/>
  </svg>
);

const EmployeesIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);

const LogoutIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
  </svg>
);

export default function Sidebar() {
  const { user, employee, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    navigate('/login');
  };

  const initials = employee?.fullName
    ? employee.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500&family=DM+Sans:wght@300;400;500&display=swap');

        .sb-root {
          width: 240px;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: linear-gradient(180deg, #081510 0%, #060e0a 100%);
          border-right: 1px solid rgba(180,155,100,0.1);
          position: relative;
          font-family: 'DM Sans', sans-serif;
        }

        /* Subtle right edge glow */
        .sb-root::after {
          content: '';
          position: absolute;
          top: 0; right: -1px; bottom: 0;
          width: 1px;
          background: linear-gradient(180deg, transparent 0%, rgba(180,155,100,0.15) 30%, rgba(180,155,100,0.15) 70%, transparent 100%);
        }

        /* Brand */
        .sb-brand {
          padding: 2rem 1.5rem 1.5rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          border-bottom: 1px solid rgba(180,155,100,0.08);
        }

        .sb-brand-logo {
          width: 36px; height: 36px;
          border-radius: 50%;
          object-fit: cover;
          border: 1px solid rgba(180,155,100,0.2);
          flex-shrink: 0;
        }

        .sb-brand-name {
          font-family: 'Cormorant Garamond', serif;
          font-size: 1rem;
          font-weight: 400;
          color: #f0e8d5;
          letter-spacing: 0.05em;
          line-height: 1.2;
        }

        .sb-brand-sub {
          font-size: 0.6rem;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: rgba(180,155,100,0.45);
          font-family: 'DM Sans', sans-serif;
        }

        /* Nav */
        .sb-nav {
          flex: 1;
          padding: 1.5rem 0.75rem;
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .sb-nav-label {
          font-size: 0.58rem;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: rgba(180,155,100,0.3);
          padding: 0 0.75rem;
          margin-bottom: 0.5rem;
          margin-top: 0.25rem;
        }

        .sb-link {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.7rem 0.75rem;
          border-radius: 2px;
          color: rgba(220,200,160,0.5);
          text-decoration: none;
          font-size: 0.82rem;
          font-weight: 400;
          letter-spacing: 0.02em;
          transition: all 0.2s;
          position: relative;
          border: 1px solid transparent;
        }

        .sb-link:hover {
          color: rgba(220,200,160,0.85);
          background: rgba(180,155,100,0.06);
          border-color: rgba(180,155,100,0.08);
        }

        .sb-link.active {
          color: #f0e8d5;
          background: rgba(27,67,50,0.4);
          border-color: rgba(180,155,100,0.15);
        }

        .sb-link.active::before {
          content: '';
          position: absolute;
          left: 0; top: 20%; bottom: 20%;
          width: 2px;
          background: linear-gradient(180deg, rgba(180,155,100,0.6), rgba(180,155,100,0.9), rgba(180,155,100,0.6));
          border-radius: 0 2px 2px 0;
        }

        .sb-link-icon {
          opacity: 0.7;
          flex-shrink: 0;
          transition: opacity 0.2s;
        }

        .sb-link:hover .sb-link-icon,
        .sb-link.active .sb-link-icon {
          opacity: 1;
        }

        /* Divider */
        .sb-div {
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(180,155,100,0.08), transparent);
          margin: 0.75rem 0;
        }

        /* User profile at bottom */
        .sb-user {
          padding: 1.25rem 1.5rem;
          border-top: 1px solid rgba(180,155,100,0.08);
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .sb-avatar {
          width: 34px; height: 34px;
          border-radius: 50%;
          background: linear-gradient(135deg, #1b4332, #2d6a4f);
          border: 1px solid rgba(180,155,100,0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.7rem;
          font-weight: 500;
          color: rgba(240,232,213,0.9);
          letter-spacing: 0.05em;
          flex-shrink: 0;
        }

        .sb-user-info { flex: 1; min-width: 0; }

        .sb-user-name {
          font-size: 0.78rem;
          font-weight: 500;
          color: rgba(240,232,213,0.85);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .sb-user-email {
          font-size: 0.62rem;
          color: rgba(180,155,100,0.4);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* Logout button */
        .sb-logout {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.65rem 0.75rem;
          border-radius: 2px;
          color: rgba(220,100,100,0.5);
          background: none;
          border: 1px solid transparent;
          cursor: pointer;
          font-family: 'DM Sans', sans-serif;
          font-size: 0.82rem;
          font-weight: 400;
          letter-spacing: 0.02em;
          transition: all 0.2s;
          width: 100%;
          text-align: left;
          margin: 0 0.75rem;
          width: calc(100% - 1.5rem);
        }

        .sb-logout:hover {
          color: rgba(220,100,100,0.85);
          background: rgba(220,80,80,0.06);
          border-color: rgba(220,80,80,0.1);
        }

        .sb-logout:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .sb-logout-bottom {
          padding: 0 0 1.25rem;
        }
      `}</style>

      <aside className="sb-root">
        {/* Brand */}
        <div className="sb-brand">
          <img src="/logoleprintemps.jpg" alt="Le Printemps" className="sb-brand-logo" />
          <div>
            <div className="sb-brand-name">Le Printemps</div>
            <div className="sb-brand-sub">Management</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sb-nav">
          <div className="sb-nav-label">Workspace</div>

          <NavLink to="/planning" className={({ isActive }) => `sb-link ${isActive ? 'active' : ''}`}>
            <span className="sb-link-icon"><CalendarIcon /></span>
            Planning
          </NavLink>

          <NavLink to="/employees" className={({ isActive }) => `sb-link ${isActive ? 'active' : ''}`}>
            <span className="sb-link-icon"><EmployeesIcon /></span>
            Employees
          </NavLink>
        </nav>

        {/* Logout */}
        <div className="sb-logout-bottom">
          <button
            className="sb-logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <span className="sb-link-icon"><LogoutIcon /></span>
            {loggingOut ? 'Signing out…' : 'Sign Out'}
          </button>
        </div>

        {/* User profile */}
        <div className="sb-user">
          <div className="sb-avatar">{initials}</div>
          <div className="sb-user-info">
            <div className="sb-user-name">{employee?.fullName || 'Unknown'}</div>
            <div className="sb-user-email">{user?.email || ''}</div>
          </div>
        </div>
      </aside>
    </>
  );
}