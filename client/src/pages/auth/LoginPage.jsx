// client/src/pages/auth/LoginPage.jsx
import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Mail, Lock, Smartphone, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import OtpLoginPanel from '../../components/auth/OtpLoginPanel';
import AuthShell, { authInput, authButton, AuthError } from '../../components/auth/AuthShell';

const HOME_BY_ROLE = { admin: '/admin', doctor: '/doctor', receptionist: '/receptionist', patient: '/patient' };

// Demo accounts created by `npm run seed`. Shown in development builds only —
// never advertise credentials on a production login page.
const DEMO = [
  { role: 'Admin',        email: 'admin@krushnamcare.com',      pass: 'Admin@123'   },
  { role: 'Doctor',       email: 'dr.johnson@krushnamcare.com', pass: 'Doctor@123'  },
  { role: 'Receptionist', email: 'reception@krushnamcare.com',  pass: 'Recep@123'   },
  { role: 'Patient',      email: 'patient1@krushnamcare.com',   pass: 'Patient@123' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  const [mode,     setMode]     = useState('email'); // 'email' | 'otp'
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  const goHome = (role) => {
    // If a protected page sent us here, a patient can return to it; staff always land on their own portal.
    navigate(HOME_BY_ROLE[role] || '/patient', { replace: true });
  };

  const submit = async (e, creds) => {
    e?.preventDefault();
    const em = (creds?.email ?? email).trim();
    const pw = creds?.pass ?? password;
    setError('');
    if (!em || !pw) { setError('Please enter your email and password'); return; }
    setLoading(true);
    try {
      const user = await login(em, pw);
      toast.success(`Welcome back, ${user.name?.split(' ')[0] || 'there'}!`);
      goHome(user.role);
    } catch (err) {
      setError(err.message || 'Could not sign in. Please try again.');
    }
    setLoading(false);
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your KrushnamCare account"
      footer={<>New to KrushnamCare? <Link to="/register" className="font-semibold text-brand-blue dark:text-sky-300 hover:underline">Create an account</Link></>}
    >
      {/* Method switch */}
      <div className="grid grid-cols-2 gap-1 p-1 mb-5 rounded-xl bg-gray-100 dark:bg-gray-700/60" role="tablist">
        {[
          { id: 'email', label: 'Email',  icon: Mail },
          { id: 'otp',   label: 'Mobile OTP', icon: Smartphone },
        ].map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={mode === id}
            onClick={() => { setMode(id); setError(''); }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === id
                ? 'bg-white dark:bg-gray-800 text-brand-navy dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
            }`}>
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {mode === 'otp' ? (
        <OtpLoginPanel onSuccess={(user) => goHome(user.role)} />
      ) : (
        <>
          <AuthError>{error}</AuthError>
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input id="login-email" type="email" autoComplete="email" autoFocus value={email}
                  onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
                  className={`${authInput} pl-10 pr-4`} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="text-xs font-semibold text-gray-600 dark:text-gray-300">Password</label>
                <Link to="/forgot-password" className="text-xs font-semibold text-brand-blue dark:text-sky-300 hover:underline">Forgot password?</Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input id="login-password" type={showPass ? 'text' : 'password'} autoComplete="current-password"
                  value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password"
                  className={`${authInput} pl-10 pr-11`} />
                <button type="button" onClick={() => setShowPass(s => !s)} aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className={authButton}>
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </>
      )}

      {import.meta.env.DEV && mode === 'email' && (
        <div className="mt-5 pt-4 border-t border-dashed border-gray-200 dark:border-gray-700">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-2">
            <KeyRound className="w-3 h-3" /> Demo accounts (dev only)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO.map(d => (
              <button key={d.role} type="button" disabled={loading}
                onClick={() => { setEmail(d.email); setPassword(d.pass); submit(null, d); }}
                className="text-xs font-semibold py-2 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-brand-sky dark:hover:bg-gray-700 hover:border-brand-blue/40 transition-colors disabled:opacity-50">
                {d.role}
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthShell>
  );
}
