// client/src/components/auth/AuthShell.jsx
// Shared split-screen layout for Login / Register / Forgot / Reset pages.
// Left: KrushnamCare brand panel (logo, tagline, highlights). Right: the form.
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CalendarCheck, ShieldCheck, HeartPulse } from 'lucide-react';

const HIGHLIGHTS = [
  { icon: CalendarCheck, text: 'Book appointments with trusted doctors in seconds' },
  { icon: HeartPulse,    text: 'Prescriptions, bills and records in one place' },
  { icon: ShieldCheck,   text: 'Your health data stays private and secure' },
];

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen flex bg-white dark:bg-gray-900">

      {/* ── Brand panel (desktop) ── */}
      <aside className="hidden lg:flex relative w-[46%] max-w-[640px] flex-col justify-between overflow-hidden
                        bg-gradient-to-br from-brand-navy via-[#0f2c6b] to-[#0a1f4d] text-white p-12">
        {/* soft decorative rings in the logo's gold/green */}
        <div className="pointer-events-none absolute -top-32 -right-32 w-[420px] h-[420px] rounded-full border border-brand-gold/30" />
        <div className="pointer-events-none absolute -top-16 -right-16 w-[300px] h-[300px] rounded-full border border-brand-gold/20" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 w-[460px] h-[460px] rounded-full bg-brand-green/15 blur-3xl" />

        <Link to="/" className="relative flex items-center gap-3 w-fit group">
          <span className="w-10 h-10 rounded-full bg-white p-0.5 shadow-lg shadow-black/30">
            <img src="/logo.jpeg" alt="KrushnamCare logo" className="w-full h-full rounded-full object-cover" />
          </span>
          <span className="font-display font-bold text-xl tracking-tight group-hover:text-brand-gold transition-colors">KrushnamCare</span>
        </Link>

        <div className="relative">
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}
            className="w-56 h-56 xl:w-64 xl:h-64 mx-auto rounded-full bg-white p-2 shadow-2xl shadow-black/40 ring-4 ring-brand-gold/40"
          >
            <img src="/logo.jpeg" alt="KrushnamCare — Care, Compassion, Wellness" className="w-full h-full rounded-full object-cover" />
          </motion.div>
          <h2 className="mt-9 text-center font-display text-2xl xl:text-3xl font-bold leading-snug">
            Care. Compassion. <span className="text-brand-gold">Wellness.</span>
          </h2>
          <ul className="mt-7 space-y-3.5 max-w-sm mx-auto">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-blue-100/90">
                <span className="mt-0.5 w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-brand-gold" />
                </span>
                <span className="pt-1">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-blue-200/60">© {new Date().getFullYear()} KrushnamCare. All rights reserved.</p>
      </aside>

      {/* ── Form side ── */}
      <main className="flex-1 flex flex-col min-h-screen bg-gradient-to-b from-brand-cream/60 to-white dark:from-gray-900 dark:to-gray-900">
        <div className="px-5 sm:px-8 pt-5 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-brand-navy dark:text-gray-400 dark:hover:text-white transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to home
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center px-5 sm:px-8 py-8">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
            className="w-full max-w-[430px]">

            {/* Logo for mobile/tablet (brand panel is hidden there) */}
            <div className="lg:hidden flex flex-col items-center text-center mb-6">
              <span className="w-24 h-24 rounded-full bg-white p-1 shadow-xl ring-2 ring-brand-gold/40">
                <img src="/logo.jpeg" alt="KrushnamCare logo" className="w-full h-full rounded-full object-cover" />
              </span>
              <span className="mt-3 font-display font-bold text-xl text-brand-navy dark:text-white">KrushnamCare</span>
            </div>

            <h1 className="font-display text-2xl sm:text-[28px] font-bold text-brand-navy dark:text-white">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>}

            <div className="mt-6 bg-white dark:bg-gray-800 rounded-2xl shadow-xl shadow-brand-navy/5 border border-gray-100 dark:border-gray-700 p-5 sm:p-6">
              {children}
            </div>

            {footer && <div className="mt-5 text-center text-sm text-gray-500 dark:text-gray-400">{footer}</div>}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

// Small shared pieces so every auth screen looks identical.
export const authInput =
  'w-full border border-gray-200 dark:border-gray-600 rounded-xl py-2.5 text-sm bg-white dark:bg-gray-700 ' +
  'text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-blue/40 ' +
  'focus:border-brand-blue transition-shadow';

export const authButton =
  'w-full bg-brand-navy hover:bg-brand-blue text-white font-semibold py-2.5 rounded-xl text-sm ' +
  'flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-md shadow-brand-navy/20';

export function AuthError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3 mb-4">
      <span className="mt-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">!</span>
      <p className="text-xs text-red-600 dark:text-red-400">{children}</p>
    </div>
  );
}
