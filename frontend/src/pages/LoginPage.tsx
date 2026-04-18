import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const LOGO_URL = '/logoleprintemps.jpg';

const schema = z.object({
  email:    z.string().email('Adresse e-mail invalide'),
  password: z.string().min(1, 'Le mot de passe est requis'),
});
type LoginForm = z.infer<typeof schema>;

export default function LoginPage() {
  const { login }   = useAuth();
  const navigate    = useNavigate();
  const [serverError, setServerError] = useState('');
  const [isLoading,   setIsLoading]   = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
      setServerError(err.message || 'Identifiants incorrects. Veuillez réessayer.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        .lp-root {
          min-height: 100vh; width: 100%;
          display: flex; overflow: hidden;
          background: #ecfdf5;
          font-family: 'Inter', sans-serif;
          color: #1e293b;
        }

        /* ── Blobs ── */
        .lp-blobs {
          position: fixed; inset: 0; overflow: hidden;
          pointer-events: none; z-index: 0;
        }
        .lp-blob {
          position: absolute; border-radius: 50%;
          mix-blend-mode: multiply; filter: blur(60px);
          animation: lp-blob 10s infinite;
        }
        .lp-blob-1 { width: 18rem; height: 18rem; background: #6ee7b7; opacity: 0.3; top: 0; left: -1rem; }
        .lp-blob-2 { width: 18rem; height: 18rem; background: #99f6e4; opacity: 0.3; top: 0; right: -1rem; animation-delay: 2s; }
        .lp-blob-3 { width: 18rem; height: 18rem; background: #86efac; opacity: 0.3; bottom: -2rem; left: 5rem; animation-delay: 4s; }
        @keyframes lp-blob {
          0%   { transform: translate(0,0) scale(1); }
          33%  { transform: translate(30px,-50px) scale(1.1); }
          66%  { transform: translate(-20px,20px) scale(0.9); }
          100% { transform: translate(0,0) scale(1); }
        }

        /* ── Left panel ── */
        .lp-left {
          display: none;
        }
        @media (min-width: 1024px) {
          .lp-left {
            display: flex; flex-direction: column; justify-content: space-between;
            width: 55%; padding: 4rem; position: relative; overflow: hidden; z-index: 10;
          }
        }
        .lp-left-bg {
          position: absolute; inset: 0;
          background: linear-gradient(135deg, #022c22 0%, #064e3b 50%, #065f46 100%);
          opacity: 0.97;
        }
        .lp-left-dots {
          position: absolute; inset: 0; opacity: 0.08;
          background-image: radial-gradient(#34d399 1px, transparent 1px);
          background-size: 30px 30px;
        }
        .lp-left-float {
          position: absolute; inset: 0; pointer-events: none;
        }
        .lp-float-icon {
          position: absolute;
          animation: lp-float 6s ease-in-out infinite;
          color: rgba(52,211,153,0.18);
        }
        @keyframes lp-float {
          0%,100% { transform: translateY(0) rotate(0deg); }
          50%      { transform: translateY(-15px) rotate(5deg); }
        }

        .lp-left-top { position: relative; z-index: 2; animation: lp-slide-up 0.8s 0.1s both; }
        .lp-brand    { display: flex; align-items: center; gap: 1rem; }
        .lp-brand-logo {
          width: 3.5rem; height: 3.5rem; border-radius: 1rem; overflow: hidden;
          border: 2px solid rgba(52,211,153,0.3); background: #022c22;
        }
        .lp-brand-logo img { width: 100%; height: 100%; object-fit: cover; }
        .lp-brand-name {
          font-weight: 700; font-size: 0.75rem; letter-spacing: 0.25em;
          text-transform: uppercase; color: #a7f3d0;
          border-bottom: 1px solid rgba(52,211,153,0.25); padding-bottom: 0.25rem;
        }

        .lp-left-mid { position: relative; z-index: 2; max-width: 42rem; animation: lp-slide-up 0.8s 0.3s both; }
        .lp-headline {
          font-size: clamp(2.8rem, 5vw, 4.2rem); font-weight: 800; line-height: 1.1;
          margin-bottom: 2rem; letter-spacing: -0.02em; color: #fff;
        }
        .lp-headline-accent {
          background: linear-gradient(90deg, #34d399, #99f6e4);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
          background-clip: text; position: relative;
        }
        .lp-headline-underline {
          position: absolute; bottom: -4px; left: 0; width: 100%;
          stroke: #10b981; opacity: 0.5;
        }
        .lp-desc { font-size: 1.05rem; color: rgba(236,253,245,0.65); line-height: 1.7; font-weight: 300; max-width: 32rem; }

        .lp-left-bot {
          position: relative; z-index: 2; display: flex; gap: 2rem;
          font-size: 0.65rem; font-family: monospace; color: rgba(52,211,153,0.45);
          animation: lp-slide-up 0.8s 0.5s both;
        }
        .lp-left-badge {
          display: flex; align-items: center; gap: 0.5rem;
          padding: 0.25rem 0.75rem; border-radius: 999px;
          background: rgba(0,0,0,0.2); backdrop-filter: blur(4px);
          border: 1px solid rgba(52,211,153,0.1);
        }

        @keyframes lp-slide-up {
          from { opacity: 0; transform: translateY(30px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        /* ── Right panel ── */
        .lp-right {
          width: 100%; display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          padding: 2rem 1rem; position: relative; z-index: 20;
        }
        @media (min-width: 1024px) {
          .lp-right { width: 45%; padding: 2rem 3rem; }
        }

        /* ── Card ── */
        .lp-card {
          width: 100%; max-width: 480px;
          background: rgba(255,255,255,0.82); backdrop-filter: blur(20px);
          border: 1px solid rgba(255,255,255,0.6);
          border-radius: 2rem;
          padding: 3.5rem;
          box-shadow: 0 40px 100px -20px rgba(6,95,70,0.15);
          position: relative; overflow: hidden;
          animation: lp-slide-up 0.8s 0.2s both;
        }
        @media (max-width: 480px) {
          .lp-card { padding: 2rem 1.5rem; border-radius: 1.5rem; }
        }

        /* corner decoration */
        .lp-card-corner {
          position: absolute; top: 0; right: 0;
          width: 8rem; height: 8rem;
          background: linear-gradient(225deg, rgba(167,243,208,0.4), transparent);
          border-bottom-left-radius: 100%;
          pointer-events: none;
        }

        /* ── Logo ── */
        .lp-logo-wrap {
          display: flex; justify-content: center;
          margin-top: -5.5rem; margin-bottom: 2rem;
          position: relative; z-index: 5;
        }
        .lp-logo-box {
          width: 6rem; height: 6rem; border-radius: 1.5rem;
          background: #fff; overflow: hidden;
          box-shadow: 0 20px 40px rgba(6,95,70,0.15), 0 0 0 1px rgba(255,255,255,0.9);
          position: relative;
          animation: lp-breathe 3s ease-in-out infinite;
        }
        .lp-logo-box img { width: 100%; height: 100%; object-fit: cover; border-radius: 1.25rem; }
        @keyframes lp-breathe {
          0%,100% { transform: scale(1); filter: brightness(1); }
          50%      { transform: scale(1.04); filter: brightness(1.08); }
        }
        .lp-logo-shimmer {
          position: absolute; inset: 0; border-radius: 1.25rem;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
          transform: translateX(-100%);
          animation: lp-shimmer 3s infinite;
        }
        @keyframes lp-shimmer {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }

        /* ── Heading ── */
        .lp-card-title { font-size: 1.75rem; font-weight: 700; color: #1e293b; text-align: center; margin-bottom: 0.4rem; }
        .lp-card-sub   { font-size: 0.85rem; color: #94a3b8; text-align: center; font-weight: 500; margin-bottom: 2rem; }

        /* ── Error banner ── */
        .lp-err-banner {
          margin-bottom: 1.25rem; padding: 0.875rem 1rem;
          border-radius: 1rem; background: rgba(254,226,226,0.8);
          border: 1px solid rgba(254,202,202,1);
          display: flex; align-items: center; gap: 0.6rem;
          font-size: 0.85rem; font-weight: 600; color: #dc2626;
          animation: lp-slide-up 0.3s ease;
        }
        .lp-err-icon {
          width: 1.5rem; height: 1.5rem; border-radius: 50%;
          background: #fee2e2; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }

        /* ── Form ── */
        .lp-form { display: flex; flex-direction: column; gap: 1.25rem; }

        .lp-field-group { display: flex; flex-direction: column; gap: 0.35rem; }
        .lp-field-label {
          font-size: 0.7rem; font-weight: 700; letter-spacing: 0.12em;
          text-transform: uppercase; color: #64748b;
          margin-left: 0.25rem;
          transition: color 0.2s;
        }
        .lp-field-group:focus-within .lp-field-label { color: #059669; }

        .lp-input-wrap { position: relative; }
        .lp-input-icon {
          position: absolute; left: 1rem; top: 50%; transform: translateY(-50%);
          color: #94a3b8; transition: color 0.2s; pointer-events: none;
        }
        .lp-field-group:focus-within .lp-input-icon { color: #10b981; }

        .lp-input {
          width: 100%;
          padding: 0.875rem 1rem 0.875rem 2.75rem;
          border-radius: 1rem; border: 2px solid transparent;
          background: rgba(255,255,255,0.7); backdrop-filter: blur(10px);
          font-size: 0.9rem; font-weight: 600; color: #1e293b;
          font-family: 'Inter', sans-serif;
          outline: none; transition: all 0.25s;
        }
        .lp-input::placeholder { color: #cbd5e1; font-weight: 400; }
        .lp-input:focus {
          background: rgba(255,255,255,0.95);
          border-color: transparent;
          box-shadow: 0 0 0 4px rgba(16,185,129,0.1);
        }
        .lp-input--err:focus { box-shadow: 0 0 0 4px rgba(220,38,38,0.1); }
        .lp-input--err { box-shadow: 0 0 0 2px rgba(220,38,38,0.25); }

        .lp-pw-toggle {
          position: absolute; right: 1rem; top: 50%; transform: translateY(-50%);
          color: #cbd5e1; background: none; border: none; cursor: pointer; padding: 0.25rem;
          border-radius: 0.5rem; transition: all 0.2s; line-height: 0;
        }
        .lp-pw-toggle:hover { color: #10b981; background: #f0fdf4; }

        .lp-field-err { font-size: 0.72rem; color: #dc2626; margin-left: 0.25rem; font-weight: 500; }

        /* ── Submit ── */
        .lp-submit {
          width: 100%; margin-top: 0.5rem;
          padding: 0.95rem 1.5rem;
          border-radius: 1rem; border: none; cursor: pointer;
          background: #022c22;
          color: #fff; font-family: 'Inter', sans-serif;
          font-size: 0.95rem; font-weight: 700; letter-spacing: 0.03em;
          display: flex; align-items: center; justify-content: center; gap: 0.6rem;
          position: relative; overflow: hidden;
          box-shadow: 0 8px 24px rgba(6,95,70,0.2);
          transition: all 0.3s;
        }
        .lp-submit:hover:not(:disabled) {
          background: #064e3b;
          transform: translateY(-2px);
          box-shadow: 0 16px 40px rgba(6,95,70,0.35);
        }
        .lp-submit:active:not(:disabled) { transform: translateY(0); }
        .lp-submit:disabled { opacity: 0.65; cursor: not-allowed; }
        .lp-submit-shine {
          position: absolute; inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
          transform: translateX(-100%);
        }
        .lp-submit:hover:not(:disabled) .lp-submit-shine {
          animation: lp-shimmer 1.5s infinite;
        }
        .lp-submit-arrow {
          transition: transform 0.2s;
        }
        .lp-submit:hover:not(:disabled) .lp-submit-arrow { transform: translateX(4px); }

        /* ── Spinner ── */
        .lp-spinner {
          width: 1.25rem; height: 1.25rem;
          border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff;
          border-radius: 50%; animation: lp-spin 0.65s linear infinite;
        }
        @keyframes lp-spin { to { transform: rotate(360deg); } }

        /* ── Footer ── */
        .lp-card-footer {
          margin-top: 2rem; text-align: center;
          font-size: 0.65rem; font-family: monospace;
          color: #94a3b8; letter-spacing: 0.08em;
        }
      `}</style>

      <div className="lp-root">
        {/* Animated background blobs */}
        <div className="lp-blobs">
          <div className="lp-blob lp-blob-1" />
          <div className="lp-blob lp-blob-2" />
          <div className="lp-blob lp-blob-3" />
        </div>

        {/* ── Left panel (PC only) ── */}
        <div className="lp-left">
          <div className="lp-left-bg" />
          <div className="lp-left-dots" />

          {/* Floating icons */}
          <div className="lp-left-float">
            <svg className="lp-float-icon" style={{top:'15%',left:'10%',animationDelay:'0s'}} width="64" height="64" viewBox="0 0 24 24" fill="currentColor"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <svg className="lp-float-icon" style={{bottom:'20%',right:'10%',animationDelay:'1s'}} width="80" height="80" viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
            <svg className="lp-float-icon" style={{top:'40%',right:'20%',animationDelay:'2s'}} width="48" height="48" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <svg className="lp-float-icon" style={{bottom:'30%',left:'15%',animationDelay:'3s'}} width="56" height="56" viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>

          {/* Brand */}
          <div className="lp-left-top">
            <div className="lp-brand">
              <div className="lp-brand-logo"><img src={LOGO_URL} alt="Le Printemps" /></div>
              <span className="lp-brand-name">Le Printemps RH</span>
            </div>
          </div>

          {/* Headline */}
          <div className="lp-left-mid">
            <h1 className="lp-headline">
              L'humain au <br />
              <span className="lp-headline-accent">
                cœur de la croissance.
                <svg className="lp-headline-underline" viewBox="0 0 200 9" fill="none"><path d="M2 7.15C31.5 2.88 132.8-4.02 198 3.02" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg>
              </span>
            </h1>
            <p className="lp-desc">
              Gérez vos talents, suivez les performances et simplifiez la gestion administrative avec une fluidité naturelle.
            </p>
          </div>

          {/* Footer badges */}
          <div className="lp-left-bot">
            <span className="lp-left-badge">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              SECURE ENVIRONMENT
            </span>
            <span>VERSION 3.0</span>
          </div>
        </div>

        {/* ── Right panel ── */}
        <div className="lp-right">
          <div className="lp-card">
            <div className="lp-card-corner" />

            {/* Floating logo */}
            <div className="lp-logo-wrap">
              <div className="lp-logo-box">
                <img src={LOGO_URL} alt="Le Printemps" />
                <div className="lp-logo-shimmer" />
              </div>
            </div>

            <h2 className="lp-card-title">Bienvenue</h2>
            <p className="lp-card-sub">Connectez-vous à votre espace</p>

            {/* Server error */}
            {serverError && (
              <div className="lp-err-banner">
                <div className="lp-err-icon">
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="6.5" stroke="#dc2626" strokeWidth="1.5"/>
                    <path d="M8 5v3.5M8 10.5v.5" stroke="#dc2626" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </div>
                {serverError}
              </div>
            )}

            <form className="lp-form" onSubmit={handleSubmit(onSubmit)} noValidate>
              {/* Email */}
              <div className="lp-field-group">
                <label className="lp-field-label">Adresse e-mail</label>
                <div className="lp-input-wrap">
                  <span className="lp-input-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  </span>
                  <input
                    {...register('email')}
                    type="email"
                    autoComplete="email"
                    placeholder="vous@leprintemps.com"
                    className={`lp-input${errors.email ? ' lp-input--err' : ''}`}
                  />
                </div>
                {errors.email && <span className="lp-field-err">{errors.email.message}</span>}
              </div>

              {/* Password */}
              <div className="lp-field-group">
                <label className="lp-field-label">Mot de passe</label>
                <div className="lp-input-wrap">
                  <span className="lp-input-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                  </span>
                  <input
                    {...register('password')}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className={`lp-input${errors.password ? ' lp-input--err' : ''}`}
                    style={{paddingRight:'3rem'}}
                  />
                  <button type="button" className="lp-pw-toggle" onClick={() => setShowPassword(v => !v)} tabIndex={-1}>
                    {showPassword
                      ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    }
                  </button>
                </div>
                {errors.password && <span className="lp-field-err">{errors.password.message}</span>}
              </div>

              {/* Submit */}
              <button type="submit" className="lp-submit" disabled={isLoading}>
                <div className="lp-submit-shine" />
                {isLoading
                  ? <span className="lp-spinner" />
                  : <>
                      Se connecter
                      <svg className="lp-submit-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                    </>
                }
              </button>
            </form>

            <p className="lp-card-footer">
              © {new Date().getFullYear()} LE PRINTEMPS RH SYSTEM
            </p>
          </div>
        </div>
      </div>
    </>
  );
}