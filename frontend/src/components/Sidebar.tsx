import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useState } from 'react';

const PlanningIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
  </svg>
);

const LiveIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4M3.5 3.5a12 12 0 0 0 0 17M20.5 3.5a12 12 0 0 1 0 17"/>
  </svg>
);

const EmployeesIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);

const LogoutIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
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
    ? employee.fullName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500&family=DM+Sans:wght@300;400;500&display=swap');

        .sb-root {
          width: 232px; min-height: 100vh; display: flex; flex-direction: column;
          background: linear-gradient(180deg, #060e0a 0%, #040a07 100%);
          border-right: 1px solid rgba(180,155,100,0.08);
          position: relative; font-family: 'DM Sans', sans-serif;
        }
        .sb-root::after {
          content: ''; position: absolute; top: 0; right: -1px; bottom: 0; width: 1px;
          background: linear-gradient(180deg, transparent 0%, rgba(180,155,100,0.12) 30%, rgba(180,155,100,0.12) 70%, transparent 100%);
        }

        .sb-brand {
          padding: 1.75rem 1.5rem 1.5rem;
          display: flex; align-items: center; gap: 0.75rem;
          border-bottom: 1px solid rgba(180,155,100,0.07);
        }
        .sb-brand-logo { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; border: 1px solid rgba(180,155,100,0.18); flex-shrink: 0; }
        .sb-brand-name { font-family: 'Cormorant Garamond', serif; font-size: 0.95rem; font-weight: 400; color: #ede0c8; letter-spacing: 0.05em; line-height: 1.2; }
        .sb-brand-sub  { font-size: 0.58rem; letter-spacing: 0.15em; text-transform: uppercase; color: rgba(180,155,100,0.38); }

        .sb-nav { flex: 1; padding: 1.25rem 0.75rem; display: flex; flex-direction: column; gap: 0.2rem; }

        .sb-nav-label {
          font-size: 0.56rem; letter-spacing: 0.2em; text-transform: uppercase;
          color: rgba(180,155,100,0.25); padding: 0 0.75rem;
          margin-bottom: 0.4rem; margin-top: 0.25rem;
        }

        .sb-link {
          display: flex; align-items: center; gap: 0.7rem;
          padding: 0.65rem 0.75rem; border-radius: 1px;
          color: rgba(200,180,130,0.42); text-decoration: none;
          font-size: 0.8rem; font-weight: 400; letter-spacing: 0.02em;
          transition: all 0.18s; position: relative;
          border: 1px solid transparent;
        }
        .sb-link:hover { color: rgba(200,180,130,0.78); background: rgba(180,155,100,0.05); border-color: rgba(180,155,100,0.07); }
        .sb-link.active {
          color: #ede0c8;
          background: rgba(27,67,50,0.35);
          border-color: rgba(180,155,100,0.13);
        }
        .sb-link.active::before {
          content: ''; position: absolute; left: 0; top: 20%; bottom: 20%; width: 2px;
          background: linear-gradient(180deg, rgba(180,155,100,0.5), rgba(180,155,100,0.85), rgba(180,155,100,0.5));
          border-radius: 0 2px 2px 0;
        }
        .sb-icon { opacity: 0.65; flex-shrink: 0; transition: opacity 0.18s; }
        .sb-link:hover .sb-icon, .sb-link.active .sb-icon { opacity: 1; }

        /* Live dot on Live link */
        .sb-live-dot {
          width: 5px; height: 5px; border-radius: 50%;
          background: rgba(80,200,130,0.85);
          box-shadow: 0 0 0 0 rgba(80,200,130,0.3);
          animation: sbpulse 2s ease-in-out infinite;
          margin-left: auto;
        }
        @keyframes sbpulse {
          0%   { box-shadow: 0 0 0 0 rgba(80,200,130,0.3); }
          70%  { box-shadow: 0 0 0 4px rgba(80,200,130,0); }
          100% { box-shadow: 0 0 0 0 rgba(80,200,130,0); }
        }

        .sb-div { height: 1px; background: linear-gradient(90deg, transparent, rgba(180,155,100,0.07), transparent); margin: 0.5rem 0; }

        .sb-logout-wrap { padding: 0 0.75rem 1rem; }
        .sb-logout {
          display: flex; align-items: center; gap: 0.7rem;
          padding: 0.65rem 0.75rem; border-radius: 1px;
          color: rgba(200,90,90,0.45); background: none;
          border: 1px solid transparent; cursor: pointer;
          font-family: 'DM Sans', sans-serif; font-size: 0.8rem;
          font-weight: 400; letter-spacing: 0.02em; transition: all 0.18s; width: 100%;
        }
        .sb-logout:hover { color: rgba(200,90,90,0.8); background: rgba(200,70,70,0.05); border-color: rgba(200,70,70,0.1); }
        .sb-logout:disabled { opacity: 0.35; cursor: not-allowed; }

        .sb-user {
          padding: 1rem 1.5rem 1.25rem;
          border-top: 1px solid rgba(180,155,100,0.07);
          display: flex; align-items: center; gap: 0.7rem;
        }
        .sb-avatar {
          width: 32px; height: 32px; border-radius: 50%;
          background: linear-gradient(135deg, #1b4332, #2d6a4f);
          border: 1px solid rgba(180,155,100,0.18);
          display: flex; align-items: center; justify-content: center;
          font-size: 0.65rem; font-weight: 500; color: rgba(237,224,200,0.85);
          flex-shrink: 0; letter-spacing: 0.04em;
        }
        .sb-user-name  { font-size: 0.76rem; font-weight: 500; color: rgba(237,224,200,0.8); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sb-user-email { font-size: 0.6rem; color: rgba(180,155,100,0.35); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      `}</style>

      <aside className="sb-root">
        <div className="sb-brand">
          <img src="/logoleprintemps.jpg" alt="Le Printemps" className="sb-brand-logo" />
          <div>
            <div className="sb-brand-name">Le Printemps</div>
            <div className="sb-brand-sub">Management</div>
          </div>
        </div>

        <nav className="sb-nav">
          <div className="sb-nav-label">Workspace</div>

          <NavLink to="/planning" className={({ isActive }) => `sb-link ${isActive ? 'active' : ''}`}>
            <span className="sb-icon"><PlanningIcon /></span>
            Planning
          </NavLink>

          <NavLink to="/live" className={({ isActive }) => `sb-link ${isActive ? 'active' : ''}`}>
            <span className="sb-icon"><LiveIcon /></span>
            Live Attendance
            <span className="sb-live-dot" />
          </NavLink>

          <div className="sb-div" />

          <NavLink to="/employees" className={({ isActive }) => `sb-link ${isActive ? 'active' : ''}`}>
            <span className="sb-icon"><EmployeesIcon /></span>
            Employees
          </NavLink>
        </nav>

        <div className="sb-logout-wrap">
          <button className="sb-logout" onClick={handleLogout} disabled={loggingOut}>
            <span className="sb-icon"><LogoutIcon /></span>
            {loggingOut ? 'Signing out…' : 'Sign Out'}
          </button>
        </div>

        <div className="sb-user">
          <div className="sb-avatar">{initials}</div>
          <div style={{minWidth:0}}>
            <div className="sb-user-name">{employee?.fullName || 'Unknown'}</div>
            <div className="sb-user-email">{user?.email || ''}</div>
          </div>
        </div>
      </aside>
    </>
  );
}