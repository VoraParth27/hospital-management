// client/src/components/auth/OtpLoginPanel.jsx
// Self-contained mobile-number + OTP login flow. Kept as its own component
// (rather than folded into LoginPage.jsx) so it can be dropped into the
// login screen with minimal changes to that already-large file.
import { useState, useRef } from 'react';
import { Phone, ShieldCheck, Loader2, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function OtpLoginPanel({ onSuccess }) {
  const { sendOtp, verifyOtp } = useAuth();
  const [step,    setStep]    = useState('phone'); // 'phone' | 'otp'
  const [phone,   setPhone]   = useState('');
  const [otp,     setOtp]     = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error,   setError]   = useState('');
  const otpRef = useRef(null);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) { setError('Enter a valid 10-digit mobile number'); return; }
    setSending(true);
    try {
      await sendOtp(digits);
      toast.success('OTP sent! (Demo mode — use 1234)');
      setStep('otp');
      setTimeout(() => otpRef.current?.focus(), 100);
    } catch (err) {
      setError(err.message || 'Could not send OTP');
    }
    setSending(false);
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    if (otp.trim().length < 4) { setError('Enter the 4-digit OTP'); return; }
    setVerifying(true);
    try {
      const user = await verifyOtp(phone.replace(/\D/g, ''), otp.trim());
      toast.success(`Welcome, ${user.name}!`);
      onSuccess(user);
    } catch (err) {
      setError(err.message || 'Invalid OTP');
    }
    setVerifying(false);
  };

  if (step === 'otp') {
    return (
      <form onSubmit={handleVerify} className="space-y-4">
        <button type="button" onClick={() => { setStep('phone'); setOtp(''); setError(''); }}
          className="flex items-center gap-1 text-xs text-gray-400 hover:text-teal-600 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" /> Change number
        </button>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Enter OTP</label>
          <p className="text-xs text-gray-400 mb-2">
            We've sent a code to +91 {phone.replace(/\D/g,'')}.{' '}
            <span className="text-teal-600 font-semibold">Demo mode: use 1234</span>
          </p>
          <div className="relative">
            <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              ref={otpRef}
              value={otp}
              onChange={e => setOtp(e.target.value.replace(/\D/g,'').slice(0,4))}
              inputMode="numeric"
              maxLength={4}
              placeholder="1234"
              autoFocus
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm tracking-[0.5em] font-semibold focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>
        </div>

        {error && <p className="text-xs text-red-500">{error}</p>}

        <button type="submit" disabled={verifying}
          className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-60">
          {verifying && <Loader2 className="w-4 h-4 animate-spin" />}
          {verifying ? 'Verifying...' : 'Verify & Login'}
        </button>

        <button type="button" onClick={handleSendOtp} disabled={sending}
          className="w-full text-xs text-gray-400 hover:text-teal-600 transition-colors">
          Didn't get it? Resend OTP
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSendOtp} className="space-y-4">
      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1.5">Mobile Number</label>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <span className="absolute left-9 top-1/2 -translate-y-1/2 text-sm text-gray-400">+91</span>
          <input
            value={phone}
            onChange={e => setPhone(e.target.value.replace(/\D/g,'').slice(0,10))}
            inputMode="numeric"
            placeholder="98765 43210"
            autoFocus
            className="w-full pl-16 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
          />
        </div>
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}

      <button type="submit" disabled={sending}
        className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-60">
        {sending && <Loader2 className="w-4 h-4 animate-spin" />}
        {sending ? 'Sending...' : 'Send OTP'}
      </button>

      <p className="text-xs text-gray-400 text-center">
        Use the mobile number linked to your account.
      </p>
    </form>
  );
}
