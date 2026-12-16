// client/src/pages/auth/RegisterPage.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, User, Mail, Phone, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import AuthShell, { authInput, authButton, AuthError } from '../../components/auth/AuthShell';

const Field = ({ id, label, icon: Icon, type = 'text', placeholder, value, onChange, autoComplete, optional }) => (
  <div>
    <label htmlFor={id} className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5">
      {label} {optional && <span className="font-normal text-gray-400">(optional)</span>}
    </label>
    <div className="relative">
      <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
      <input id={id} type={type} value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete}
        className={`${authInput} pl-10 pr-4`} />
    </div>
  </div>
);

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm]       = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error,   setError]     = useState('');

  const upd = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.password) { setError('Name, email and password are required'); return; }
    if (form.password.length < 6)       { setError('Password must be at least 6 characters'); return; }
    if (form.password !== form.confirm) { setError('Passwords do not match'); return; }
    setLoading(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password, 'patient', form.phone.trim());
      toast.success('Account created — welcome to KrushnamCare!');
      navigate('/patient', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed');
    }
    setLoading(false);
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join KrushnamCare to book visits and manage your health"
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-brand-blue dark:text-sky-300 hover:underline">Sign in</Link></>}
    >
      <AuthError>{error}</AuthError>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field id="reg-name"  label="Full name"     icon={User}  value={form.name}  onChange={upd('name')}  placeholder="Your full name" autoComplete="name" />
        <Field id="reg-email" label="Email address" icon={Mail}  type="email" value={form.email} onChange={upd('email')} placeholder="you@example.com" autoComplete="email" />
        <Field id="reg-phone" label="Mobile number" icon={Phone} type="tel" value={form.phone} onChange={upd('phone')} placeholder="+91 XXXXX XXXXX" autoComplete="tel" optional />

        <div>
          <label htmlFor="reg-pass" className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5">Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input id="reg-pass" type={showPass ? 'text' : 'password'} autoComplete="new-password" value={form.password}
              onChange={upd('password')} placeholder="At least 6 characters" className={`${authInput} pl-10 pr-11`} />
            <button type="button" onClick={() => setShowPass(s => !s)} aria-label={showPass ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600">
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <Field id="reg-confirm" label="Confirm password" icon={Lock} type={showPass ? 'text' : 'password'}
          value={form.confirm} onChange={upd('confirm')} placeholder="Repeat your password" autoComplete="new-password" />

        <button type="submit" disabled={loading} className={authButton}>
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
