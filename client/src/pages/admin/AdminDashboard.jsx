import { Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, LayoutDashboard, Database, Users, Package,
  CreditCard, Settings, Mail, ChevronDown,
  LogOut, User, RefreshCw, Stethoscope, CalendarClock, Star, MessageSquare,
  Menu, X, Sun, Moon,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

// Pages
import AdminHome          from './AdminHome';
import AdminMasterData    from './AdminMasterData';
import AdminUsers         from './AdminUsersPage';
import AdminDoctors       from './AdminDoctors';
import AdminAppointments  from './AdminAppointments';
import AdminInventory     from './AdminInventory';
import AdminFinance       from './AdminFinance';
import AdminTestimonials  from './AdminTestimonials';
import AdminMessages      from './AdminMessages';
import AdminSettings      from './AdminSettings';

const NAV_LINKS = [
  { label: 'Dashboard',      to: '/admin',              icon: LayoutDashboard },
  { label: 'Master Data',    to: '/admin/master',       icon: Database        },
  { label: 'Users',          to: '/admin/users',        icon: Users           },
  { label: 'Doctors',        to: '/admin/doctors',      icon: Stethoscope     },
  { label: 'Appointments',   to: '/admin/appointments', icon: CalendarClock   },
  { label: 'Inventory',      to: '/admin/inventory',    icon: Package         },
  { label: 'Finance & Billing', to: '/admin/finance',   icon: CreditCard      },
  { label: 'Testimonials',   to: '/admin/testimonials', icon: Star            },
  { label: 'Messages',       to: '/admin/messages',     icon: MessageSquare   },
  { label: 'Settings',       to: '/admin/settings',     icon: Settings        },
];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { isDark, toggle } = useTheme();
  const navigate = useNavigate();
  const [dropOpen, setDropOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const dropRef = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (dropRef.current && !dropRef.current.contains(e.target)) setDropOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* ── Top Navbar ── */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="flex items-center justify-between h-14 px-3 sm:px-6">
          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileNavOpen(o => !o)}
            className="md:hidden p-2 -ml-1 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
            aria-label="Toggle navigation menu"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo */}
          <div className="flex items-center gap-2">
            <img
            src="/logo.jpeg"
            alt="KrushnamCare logo"
             className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center"
              
            />
            <span className="text-base sm:text-lg font-bold text-gray-800 dark:text-white truncate">KrushnamCare</span>
          </div>

          {/* Nav Links — desktop only */}
          <nav className="hidden md:flex items-center gap-1 overflow-x-auto">
            {NAV_LINKS.map(({ label, to }) => (
              <NavLink key={to} to={to} end={to === '/admin'}
                className={({ isActive }) =>
                  `px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white'
                  }`
                }>
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Right icons */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button onClick={toggle} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700">
              {isDark ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button onClick={() => navigate('/admin/messages')}
              className="hidden sm:inline-flex p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 transition-colors relative" title="Messages">
              <Mail className="w-4 h-4" />
            </button>

            {/* User dropdown */}
            <div className="relative" ref={dropRef}>
              <button onClick={() => setDropOpen(d => !d)}
                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <div className="w-7 h-7 rounded-full bg-teal-100 dark:bg-teal-900/30 border-2 border-teal-300 dark:border-teal-700 flex items-center justify-center text-teal-700 dark:text-teal-400 text-xs font-bold flex-shrink-0">
                  {user?.name?.[0]?.toUpperCase() || 'A'}
                </div>
              </button>

              <AnimatePresence>
                {dropOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-1 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 border-b border-gray-50 dark:border-gray-700">
                      <p className="text-sm font-semibold text-gray-800 dark:text-white">{user?.name}</p>
                      <p className="text-xs text-gray-400 truncate">{user?.email}</p>
                      <span className="text-xs bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 font-bold px-2 py-0.5 rounded-full capitalize">
                        {user?.role}
                      </span>
                    </div>
                    <button onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                      <LogOut className="w-4 h-4" /> Sign out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Mobile nav drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden border-t border-gray-100 dark:border-gray-700 overflow-hidden"
            >
              <div className="flex flex-col p-2 max-h-[70vh] overflow-y-auto">
                {NAV_LINKS.map(({ label, to, icon: Icon }) => (
                  <NavLink key={to} to={to} end={to === '/admin'}
                    onClick={() => setMobileNavOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-teal-600 text-white'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`
                    }>
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {label}
                  </NavLink>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* ── Content ── */}
      <main className="flex-1">
        <Routes>
          <Route index          element={<AdminHome />}        />
          <Route path="master"  element={<AdminMasterData />}  />
          <Route path="users/*" element={<AdminUsers />}       />
          <Route path="doctors" element={<AdminDoctors />}     />
          <Route path="appointments" element={<AdminAppointments />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="finance" element={<AdminFinance />}     />
          <Route path="testimonials" element={<AdminTestimonials />} />
          <Route path="messages" element={<AdminMessages />}   />
          <Route path="settings/*" element={<AdminSettings />} />
        </Routes>
      </main>
    </div>
  );
}
