// client/src/pages/receptionist/ReceptionistDashboard.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LogOut, Sun, Moon,
  Calendar, BookOpen, UserPlus, CheckSquare,
  CreditCard, User, FileText, Menu, X,
} from 'lucide-react';
import { useAuth }  from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

// Tab pages
import RecepAppointments       from './tabs/RecepAppointments';
import RecepBookingRequests    from './tabs/RecepBookingRequests';
import RecepPatientRegistration from './tabs/RecepPatientRegistration';
import RecepCheckIn            from './tabs/RecepCheckIn';
import RecepBilling            from './tabs/RecepBilling';
import RecepPatientDetails     from './tabs/RecepPatientDetails';
import RecepClaimForm          from './tabs/RecepClaimForm';

const TABS = [
  { id:'appointments',    label:'Appointments',        icon:Calendar    },
  { id:'booking',         label:'Booking Requests',    icon:BookOpen    },
  { id:'registration',    label:'Patients Registration',icon:UserPlus   },
  { id:'checkin',         label:'Check-In',            icon:CheckSquare },
  { id:'billing',         label:'Billing',             icon:CreditCard  },
  { id:'patientdetails',  label:'Patient Details',     icon:User        },
  { id:'claimform',       label:'Claim Form',          icon:FileText    },
];

export default function ReceptionistDashboard() {
  const { user, logout }   = useAuth();
  const { isDark, toggle } = useTheme();
  const navigate  = useNavigate();
  const [active, setActive] = useState('appointments');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login', { replace:true }); };

  const renderTab = () => {
    switch(active) {
      case 'appointments':   return <RecepAppointments />;
      case 'booking':        return <RecepBookingRequests />;
      case 'registration':   return <RecepPatientRegistration />;
      case 'checkin':        return <RecepCheckIn />;
      case 'billing':        return <RecepBilling />;
      case 'patientdetails': return <RecepPatientDetails />;
      case 'claimform':      return <RecepClaimForm />;
      default:               return <RecepAppointments />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* ── Top Nav ── */}
      <header className="bg-white dark:bg-gray-800 border-t-4 border-t-orange-500 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="flex items-center justify-between px-3 sm:px-4 h-12">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMobileNavOpen(o => !o)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
              aria-label="Toggle navigation menu"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            {/* Logo */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <img src="/logo.jpeg" alt="KrushnamCare logo" className="w-7 h-7 rounded-full object-cover" />
              <span className="text-sm font-bold text-gray-900 dark:text-white hidden xs:inline">KrushnamCare</span>
            </div>
          </div>

          {/* Tabs — desktop/tablet only */}
          <nav className="hidden lg:flex items-center gap-0.5 overflow-x-auto">
            {TABS.map(({ id, label }) => (
              <button key={id} onClick={() => setActive(id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  active === id
                    ? 'bg-orange-500 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}>
                {label}
              </button>
            ))}
          </nav>

          {/* Right icons */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button onClick={toggle} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700">
              {isDark ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button onClick={handleLogout}
              className="w-7 h-7 rounded-full bg-orange-500 flex items-center justify-center text-white text-xs font-bold ml-1">
              {user?.name?.[0]?.toUpperCase() || 'R'}
            </button>
          </div>
        </div>

        {/* Mobile/tablet nav drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden border-t border-gray-100 dark:border-gray-700 overflow-hidden"
            >
              <div className="flex flex-col p-2 max-h-[70vh] overflow-y-auto">
                {TABS.map(({ id, label, icon:Icon }) => (
                  <button key={id}
                    onClick={() => { setActive(id); setMobileNavOpen(false); }}
                    className={`flex items-center gap-3 text-left px-4 py-3 rounded-lg text-sm font-semibold transition-colors ${
                      active === id
                        ? 'bg-orange-500 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}>
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {label}
                  </button>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* ── Content ── */}
      <main className="flex-1 overflow-hidden">
        {renderTab()}
      </main>
    </div>
  );
}
