// client/src/pages/auth/ResetPasswordPage.jsx
// Target of the e-mailed link: /reset-password?token=...  (this route was missing
// entirely before, so the reset e-mail led to a dead page).
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Loader2, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import AuthShell, { authInput, authButton, AuthError } from '../../components/auth/AuthShell';

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [show,     setShow]     = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(token ? '' : 'This reset link is missing its token. Please request a new one.');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6)  { setError('Password must be at least 6 characters'); return; }
    if (password !== confirm) { setError('Passwords do not match'); return; }
    setLoading(true);
    try {
      await resetPassword(token, password);
      toast.success('Password updated — please sign in');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message || 'This link is invalid or has expired. Please request a new one.');
    }
    setLoading(false);
  };

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Make it at least 6 characters"
      footer={<Link to="/login" className="font-semibold text-brand-blue dark:text-sky-300 hover:underline">← Back to sign in</Link>}
    >
      <AuthError>{error}</AuthError>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="rp-pass" className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5">New password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input id="rp-pass" type={show ? 'text' : 'password'} autoComplete="new-password" autoFocus value={password}
              onChange={e => setPassword(e.target.value)} placeholder="New password" className={`${authInput} pl-10 pr-11`} />
            <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600">
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="rp-confirm" className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5">Confirm new password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input id="rp-confirm" type={show ? 'text' : 'password'} autoComplete="new-password" value={confirm}
              onChange={e => setConfirm(e.target.value)} placeholder="Repeat new password" className={`${authInput} pl-10 pr-4`} />
          </div>
        </div>
        <button type="submit" disabled={loading || !token} className={authButton}>
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? 'Updating…' : 'Update password'}
        </button>
      </form>
    </AuthShell>
  );
}
