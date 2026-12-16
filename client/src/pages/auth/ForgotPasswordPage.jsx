// client/src/pages/auth/ForgotPasswordPage.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Loader2, CheckCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AuthShell, { authInput, authButton, AuthError } from '../../components/auth/AuthShell';

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();
  const [email,   setEmail]   = useState('');
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);
  const [error,   setError]   = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) { setError('Please enter your email address'); return; }
    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    }
    setLoading(false);
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We’ll email you a link to choose a new one"
      footer={<Link to="/login" className="font-semibold text-brand-blue dark:text-sky-300 hover:underline">← Back to sign in</Link>}
    >
      {sent ? (
        <div className="text-center py-3">
          <CheckCircle className="w-12 h-12 text-brand-green mx-auto mb-3" />
          <h3 className="text-base font-bold text-gray-800 dark:text-white mb-1">Check your inbox</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">If <span className="font-semibold">{email}</span> is registered, a reset link is on its way. The link expires in 30 minutes.</p>
        </div>
      ) : (
        <>
          <AuthError>{error}</AuthError>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="fp-email" className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input id="fp-email" type="email" autoFocus autoComplete="email" value={email}
                  onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className={`${authInput} pl-10 pr-4`} />
              </div>
            </div>
            <button type="submit" disabled={loading} className={authButton}>
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
