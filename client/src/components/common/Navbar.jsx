// client/src/components/common/Navbar.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Sun, Moon, Menu, X, User, LogOut, LayoutDashboard, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import BookAppointmentModal from '../appointment/BookAppointmentModal';

const NAV = [
  { label:'Services',    to:'/services' },
  { label:'Doctors',     to:'/doctors'  },
  { label:'Testimonials',   to:'/testimonials'  },
  { label:'Contact',     to:'/contact'  },
];

export default function Navbar() {
  const { user, logout }   = useAuth();
  const { isDark, toggle } = useTheme();
  const navigate  = useNavigate();
  const { pathname } = useLocation();

  const [menu,    setMenu]    = useState(false);
  const [drop,    setDrop]    = useState(false);
  const [booking, setBooking] = useState(false);
  const [scrolled,setScrolled]= useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', fn, { passive:true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  useEffect(() => { setMenu(false); setDrop(false); }, [pathname]);

  const dashPath = () => {
    if (!user) return '/dashboard';
    const m = { admin:'/admin', doctor:'/doctor', receptionist:'/receptionist' };
    return m[user.role] || '/patient';
  };

  const handleLogout = () => { logout(); navigate('/', { replace:true }); };

  return (
    <>
      <nav className={`fixed top-0 inset-x-0 z-50 h-14 transition-all duration-200 ${
        scrolled
          ? 'bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-sm'
          : 'bg-white dark:bg-gray-900'
      } border-b border-gray-100 dark:border-gray-800`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-4">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 flex-shrink-0">
            <img src="/logo.jpeg" alt="KrushnamCare logo" className="w-8 h-8 rounded-full object-cover shadow-sm shadow-teal-200" />
            <span className="text-base font-bold text-gray-900 dark:text-white">KrushnamCare</span>
          </Link>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-0.5">
            {NAV.map(({ label, to }) => (
              <Link key={to} to={to}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  pathname === to
                    ? 'text-teal-600 bg-teal-50 dark:text-teal-400 dark:bg-teal-900/20'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}>
                {label}
              </Link>
            ))}
          </div>

          {/* Right */}
          <div className="flex items-center gap-1.5">
            {/* Dark toggle */}
            <button onClick={toggle} aria-label="Toggle theme"
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              {isDark
                ? <Sun  className="w-4 h-4 text-yellow-400" />
                : <Moon className="w-4 h-4" />
              }
            </button>

            {/* Book button */}
            <button onClick={() => setBooking(true)}
              className="hidden sm:block bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm">
              Book Appointment
            </button>

            {/* User or Login */}
            {user ? (
              <div className="relative">
                <button onClick={() => setDrop(d => !d)}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <div className="w-7 h-7 rounded-full bg-teal-100 dark:bg-teal-900/40 flex items-center justify-center text-teal-700 dark:text-teal-400 font-bold text-xs">
                    {user.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <span className="hidden sm:block text-xs font-semibold text-gray-700 dark:text-gray-300 max-w-[70px] truncate">
                    {user.name?.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3 h-3 text-gray-400" />
                </button>

                <AnimatePresence>
                  {drop && (
                    <motion.div
                      initial={{ opacity:0, y:6, scale:0.97 }}
                      animate={{ opacity:1, y:0, scale:1 }}
                      exit={{ opacity:0, y:6, scale:0.97 }}
                      transition={{ duration:0.15 }}
                      className="absolute right-0 top-full mt-1 w-52 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden z-50"
                    >
                      <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                        <p className="text-sm font-bold text-gray-800 dark:text-white truncate">{user.name}</p>
                        <p className="text-xs text-gray-400 truncate">{user.email}</p>
                        <span className="inline-block mt-1 text-xs bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 font-bold px-2 py-0.5 rounded-full capitalize">
                          {user.role}
                        </span>
                      </div>
                      <Link to={dashPath()}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                        <LayoutDashboard className="w-4 h-4 text-teal-500" /> Dashboard
                      </Link>
                      <button onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                        <LogOut className="w-4 h-4" /> Sign out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link to="/login"
                className="text-sm font-semibold text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600 hover:border-teal-400 hover:text-teal-600 dark:hover:text-teal-400 px-3.5 py-2 rounded-lg transition-colors">
                Login
              </Link>
            )}

            {/* Mobile menu btn */}
            <button onClick={() => setMenu(m => !m)}
              className="md:hidden p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              {menu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {menu && (
            <motion.div
              initial={{ height:0, opacity:0 }}
              animate={{ height:'auto', opacity:1 }}
              exit={{ height:0, opacity:0 }}
              className="md:hidden border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden"
            >
              <div className="px-4 py-3 space-y-1">
                {NAV.map(({ label, to }) => (
                  <Link key={to} to={to}
                    className="block px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">
                    {label}
                  </Link>
                ))}
                <button onClick={() => { setMenu(false); setBooking(true); }}
                  className="w-full text-center px-3 py-2.5 bg-teal-600 text-white rounded-lg text-sm font-semibold mt-2">
                  Book Appointment
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Spacer for fixed navbar */}
      <div className="h-14" />

      {/* Booking modal */}
      <AnimatePresence>
        {booking && <BookAppointmentModal onClose={() => setBooking(false)} />}
      </AnimatePresence>
    </>
  );
}
