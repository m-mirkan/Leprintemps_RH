import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const schema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    setServerError('');
    try {
      await login(data.email, data.password);
      navigate('/planning');
    } catch (err: any) {
      setServerError(err.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=DM+Sans:wght@300;400;500&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        .lp-root {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          font-family: 'DM Sans', sans-serif;
          background: #060f0a;
        }

        /* Layered background */
        .lp-bg-1 {
          position: fixed; inset: 0;
          background: radial-gradient(ellipse at 15% 60%, #0d2b1e 0%, #081510 60%, #040a07 100%);
        }
        .lp-bg-2 {
          position: fixed; inset: 0;
          background: radial-gradient(ellipse at 85% 30%, rgba(45,106,79,0.15) 0%, transparent 60%);
        }
        .lp-grain {
          position: fixed; inset: 0; z-index: 1;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E");
          opacity: 0.6;
          pointer-events: none;
        }

        /* Decorative lines */
        .lp-line-h {
          position: fixed;
          left: 0; right: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent 0%, rgba(180,155,100,0.08) 30%, rgba(180,155,100,0.08) 70%, transparent 100%);
        }
        .lp-line-h-top { top: 15%; }
        .lp-line-h-bot { bottom: 15%; }

        .lp-card {
          position: relative; z-index: 10;
          width: 100%; max-width: 400px;
          margin: 1.5rem;
          padding: 3.5rem 3rem;
          background: linear-gradient(160deg, rgba(13,33,22,0.92) 0%, rgba(8,20,13,0.96) 100%);
          border: 1px solid rgba(180,155,100,0.15);
          border-radius: 1px;
          backdrop-filter: blur(24px);
          box-shadow:
            0 0 0 1px rgba(180,155,100,0.04),
            0 30px 80px rgba(0,0,0,0.7),
            0 0 60px rgba(13,43,30,0.3) inset;
          animation: lp-rise 0.7s cubic-bezier(0.16,1,0.3,1) both;
        }

        @keyframes lp-rise {
          from { opacity: 0; transform: translateY(30px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* Corner ornaments */
        .lp-card::before, .lp-card::after {
          content: '';
          position: absolute;
          width: 20px; height: 20px;
          border-color: rgba(180,155,100,0.3);
          border-style: solid;
        }
        .lp-card::before {
          top: -1px; left: -1px;
          border-width: 1px 0 0 1px;
        }
        .lp-card::after {
          bottom: -1px; right: -1px;
          border-width: 0 1px 1px 0;
        }

        .lp-logo-wrap {
          display: flex; justify-content: center;
          margin-bottom: 2rem;
        }

        .lp-logo {
          width: 72px; height: 72px;
          border-radius: 50%;
          object-fit: cover;
          border: 1px solid rgba(180,155,100,0.25);
          box-shadow: 0 0 40px rgba(27,67,50,0.5), 0 0 0 6px rgba(180,155,100,0.04);
          animation: lp-glow 3s ease-in-out infinite alternate;
        }

        @keyframes lp-glow {
          from { box-shadow: 0 0 30px rgba(27,67,50,0.4), 0 0 0 6px rgba(180,155,100,0.03); }
          to   { box-shadow: 0 0 50px rgba(27,67,50,0.7), 0 0 0 6px rgba(180,155,100,0.07); }
        }

        .lp-title {
          font-family: 'Cormorant Garamond', serif;
          font-size: 1.6rem;
          font-weight: 300;
          color: #f0e8d5;
          text-align: center;
          letter-spacing: 0.08em;
          margin-bottom: 0.3rem;
        }

        .lp-subtitle {
          text-align: center;
          font-size: 0.65rem;
          font-weight: 400;
          letter-spacing: 0.25em;
          text-transform: uppercase;
          color: rgba(180,155,100,0.5);
          margin-bottom: 2.5rem;
        }

        .lp-divider {
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(180,155,100,0.2), transparent);
          margin-bottom: 2.5rem;
        }

        .lp-form { display: flex; flex-direction: column; gap: 1.5rem; }

        .lp-field { display: flex; flex-direction: column; gap: 0.45rem; }

        .lp-label {
          font-size: 0.65rem;
          font-weight: 500;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: rgba(220,200,160,0.6);
        }

        .lp-input {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(180,155,100,0.15);
          border-radius: 1px;
          padding: 0.8rem 1rem;
          color: #f0e8d5;
          font-family: 'DM Sans', sans-serif;
          font-size: 0.875rem;
          font-weight: 300;
          outline: none;
          transition: all 0.25s;
          width: 100%;
        }
        .lp-input::placeholder { color: rgba(180,155,100,0.2); }
        .lp-input:focus {
          border-color: rgba(180,155,100,0.45);
          background: rgba(255,255,255,0.05);
          box-shadow: 0 0 0 3px rgba(180,155,100,0.06);
        }
        .lp-input--err { border-color: rgba(220,80,80,0.4) !important; }

        .lp-err {
          font-size: 0.7rem;
          color: #e07070;
          letter-spacing: 0.02em;
        }

        .lp-server-err {
          display: flex; align-items: center; gap: 0.5rem;
          background: rgba(220,80,80,0.07);
          border: 1px solid rgba(220,80,80,0.18);
          border-radius: 1px;
          padding: 0.65rem 0.8rem;
          font-size: 0.78rem;
          color: #e07070;
        }

        .lp-btn {
          margin-top: 0.25rem;
          background: linear-gradient(135deg, #1b4332 0%, #2d6a4f 100%);
          border: 1px solid rgba(180,155,100,0.25);
          border-radius: 1px;
          padding: 0.9rem 1rem;
          color: #f0e8d5;
          font-family: 'DM Sans', sans-serif;
          font-size: 0.72rem;
          font-weight: 500;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.25s;
          display: flex; align-items: center; justify-content: center;
          min-height: 50px;
          position: relative;
          overflow: hidden;
        }
        .lp-btn::before {
          content: '';
          position: absolute; inset: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0.05) 0%, transparent 100%);
          opacity: 0;
          transition: opacity 0.2s;
        }
        .lp-btn:hover:not(:disabled)::before { opacity: 1; }
        .lp-btn:hover:not(:disabled) {
          border-color: rgba(180,155,100,0.45);
          box-shadow: 0 6px 24px rgba(27,67,50,0.5);
          transform: translateY(-1px);
        }
        .lp-btn:active:not(:disabled) { transform: translateY(0); }
        .lp-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .lp-spinner {
          width: 16px; height: 16px;
          border: 1.5px solid rgba(240,232,213,0.3);
          border-top-color: #f0e8d5;
          border-radius: 50%;
          animation: spin 0.65s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .lp-footer {
          margin-top: 2.5rem;
          text-align: center;
          font-size: 0.62rem;
          color: rgba(180,155,100,0.25);
          letter-spacing: 0.12em;
        }
      `}</style>

      <div className="lp-root">
        <div className="lp-bg-1" />
        <div className="lp-bg-2" />
        <div className="lp-grain" />
        <div className="lp-line-h lp-line-h-top" />
        <div className="lp-line-h lp-line-h-bot" />

        <div className="lp-card">
          <div className="lp-logo-wrap">
            <img src="/logoleprintemps.jpg" alt="Le Printemps" className="lp-logo" />
          </div>

          <h1 className="lp-title">Le Printemps</h1>
          <p className="lp-subtitle">Staff Management Portal</p>
          <div className="lp-divider" />

          <form className="lp-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="lp-field">
              <label className="lp-label">Email Address</label>
              <input
                {...register('email')}
                type="email"
                autoComplete="email"
                placeholder="you@leprintemps.com"
                className={`lp-input ${errors.email ? 'lp-input--err' : ''}`}
              />
              {errors.email && <span className="lp-err">{errors.email.message}</span>}
            </div>

            <div className="lp-field">
              <label className="lp-label">Password</label>
              <input
                {...register('password')}
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className={`lp-input ${errors.password ? 'lp-input--err' : ''}`}
              />
              {errors.password && <span className="lp-err">{errors.password.message}</span>}
            </div>

            {serverError && (
              <div className="lp-server-err">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="6.5" stroke="#e07070" strokeWidth="1.5"/>
                  <path d="M8 5v3.5M8 10.5v.5" stroke="#e07070" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                {serverError}
              </div>
            )}

            <button type="submit" className="lp-btn" disabled={isLoading}>
              {isLoading ? <span className="lp-spinner" /> : 'Sign In'}
            </button>
          </form>

          <p className="lp-footer">Le Printemps © {new Date().getFullYear()}</p>
        </div>
      </div>
    </>
  );
}