// client/src/pages/doctor/DoctorDashboard.jsx
// Doctor portal shell — deliberately a different layout from the admin panel:
// navy sidebar + clinical workspace header (admin uses a teal top-nav).

import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardList, Pill, Users, Share2, CalendarDays, UserCircle,
  Menu, X, Sun, Moon, LogOut, RefreshCw, Activity, ChevronDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../utils/api';

// Pages
import PatientDetails from './DoctorPatientDetails';
import Prescription   from './DoctorPrescription';
import ManagePatients from './DoctorManagePatients';
import Reference      from './DoctorReference';
import MySchedule     from './DoctorSchedulePage';
import MyProfile      from './DoctorMyProfile';

const NAV = [
  { label: 'Patient Details', to: '/doctor',              icon: ClipboardList, end: true },
  { label: 'Prescription',    to: '/doctor/prescription', icon: Pill         },
  { label: 'Manage Patients', to: '/doctor/patients',     icon: Users        },
  { label: 'Reference',       to: '/doctor/reference',    icon: Share2       },
  { label: 'My Schedule',     to: '/doctor/schedule',     icon: CalendarDays },
  { label: 'My Profile',      to: '/doctor/profile',      icon: UserCircle   },
];

function SidebarBody({ user, onNavigate, onLogout }) {
  return (
    <div className="flex flex-col h-full text-white">
      {/* Brand */}
      <div className="px-5 pt-6 pb-5 flex items-center gap-3 border-b border-white/10">
        <div className="w-11 h-11 rounded-full bg-white p-0.5 flex-shrink-0 shadow-lg shadow-black/20">
          <img src="/logo.jpeg" alt="KrushnamCare logo" className="w-full h-full rounded-full object-cover" />
        </div>
        <div className="min-w-0 leading-tight">
          <p className="font-display font-bold text-base tracking-tight">KrushnamCare</p>
          <p className="text-[11px] uppercase tracking-[0.18em] text-brand-gold font-semibold">Doctor Portal</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV.map(({ label, to, icon: Icon, end }) => (
          <NavLink
            key={to} to={to} end={end} onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 pl-3 pr-3 py-2.5 rounded-xl text-sm font-medium border-l-[3px] transition-all ${
                isActive
                  ? 'bg-white/15 border-brand-gold text-white shadow-inner'
                  : 'border-transparent text-blue-100/80 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="w-[18px] h-[18px] flex-shrink-0" />
            <span className="flex-1">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Doctor card + sign out */}
      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="flex items-center gap-3 bg-white/10 rounded-xl p-3">
          <div className="w-9 h-9 rounded-full bg-brand-gold text-brand-navy font-bold flex items-center justify-center flex-shrink-0">
            {(user?.name || 'D')[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{user?.name}</p>
            <p className="text-[11px] text-blue-200/80 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 text-sm font-semibold py-2.5 rounded-xl bg-white/10 hover:bg-red-500/90 transition-colors"
        >
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </div>
    </div>
  );
}

export default function DoctorDashboard() {
  const { user, logout }   = useAuth();
  const { isDark, toggle } = useTheme();
  const navigate  = useNavigate();
  const location  = useLocation();

  const [queue,       setQueue]       = useState([]);
  const [queueOpen,   setQueueOpen]   = useState(false);
  const [refreshing,  setRefreshing]  = useState(false);
  const [drawerOpen,  setDrawerOpen]  = useState(false);
  const [currentPatient, setCurrentPatient] = useState(null);

  const fetchQueue = useCallback(async () => {
    setRefreshing(true);
    try {
      const { data } = await api.get('/appointments/doctor');
      const today = new Date().toDateString();
      setQueue((data.appointments || []).filter(a =>
        new Date(a.date).toDateString() === today && ['pending', 'approved'].includes(a.status)
      ));
    } catch { /* queue is a convenience — never block the portal */ }
    finally { setRefreshing(false); }
  }, []);

  useEffect(() => { fetchQueue(); }, [fetchQueue]);
  useEffect(() => { setDrawerOpen(false); }, [location.pathname]);

  const handleLogout = () => { logout(); navigate('/login', { replace: true }); };

  const pickFromQueue = (a) => {
    if (!a.patient?._id) {
      toast('This is a website booking — there is no patient record yet. Ask reception to register the patient.', { icon: 'ℹ️' });
      return;
    }
    setCurrentPatient(a.patient);
    setQueueOpen(false);
    navigate('/doctor');
  };

  const pageTitle = (NAV.find(n => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to))) || NAV[0]).label;
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900 flex" style={{ fontFamily: 'Inter, Arial, sans-serif' }}>

      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 flex-shrink-0 fixed inset-y-0 left-0 z-40 bg-gradient-to-b from-brand-navy via-[#0f2c6b] to-[#0a1f4d]">
        <SidebarBody user={user} onLogout={handleLogout} />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40" />
            <motion.aside initial={{ x: -288 }} animate={{ x: 0 }} exit={{ x: -288 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="lg:hidden fixed inset-y-0 left-0 w-72 z-50 bg-gradient-to-b from-brand-navy via-[#0f2c6b] to-[#0a1f4d] shadow-2xl">
              <button onClick={() => setDrawerOpen(false)} className="absolute top-4 right-4 p-1.5 text-white/70 hover:text-white">
                <X className="w-5 h-5" />
              </button>
              <SidebarBody user={user} onNavigate={() => setDrawerOpen(false)} onLogout={handleLogout} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Workspace */}
      <div className="flex-1 min-w-0 lg:ml-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-gray-800/90 backdrop-blur border-b border-slate-200 dark:border-gray-700">
          <div className="h-14 px-3 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button onClick={() => setDrawerOpen(true)} aria-label="Open menu"
                className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-700">
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-brand-navy dark:text-white truncate">{pageTitle}</h1>
                <p className="hidden sm:block text-[11px] text-slate-400">{today}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Today's queue */}
              <div className="relative">
                <button onClick={() => setQueueOpen(o => !o)}
                  className="flex items-center gap-2 pl-3 pr-2.5 py-1.5 rounded-full bg-brand-sky dark:bg-brand-navy/40 text-brand-navy dark:text-blue-200 text-xs font-semibold hover:brightness-95 transition">
                  <Activity className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline">Today's queue</span>
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-brand-navy text-white flex items-center justify-center text-[11px]">{queue.length}</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${queueOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {queueOpen && (
                    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
                      className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-gray-700 overflow-hidden z-50">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-gray-700">
                        <p className="text-sm font-bold text-brand-navy dark:text-white">Patients waiting today</p>
                        <button onClick={fetchQueue} className="p-1 text-slate-400 hover:text-brand-navy" aria-label="Refresh queue">
                          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-50 dark:divide-gray-700">
                        {queue.length === 0 ? (
                          <p className="px-4 py-8 text-center text-xs text-slate-400">No patients in the queue</p>
                        ) : queue.map(a => (
                          <button key={a._id} onClick={() => pickFromQueue(a)}
                            className="w-full text-left px-4 py-3 hover:bg-brand-sky/60 dark:hover:bg-gray-700 transition-colors flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-brand-sky text-brand-navy text-xs font-bold flex items-center justify-center flex-shrink-0">
                              {(a.patient?.name || a.patientName || '?')[0].toUpperCase()}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold text-slate-800 dark:text-white truncate">{a.patient?.name || a.patientName || 'Walk-in patient'}</span>
                              <span className="block text-[11px] text-slate-400 truncate">{a.timeSlot || a.preferredTime || 'Any time'}{a.reason ? ` · ${a.reason}` : ''}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button onClick={toggle} aria-label="Toggle theme"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-gray-700">
                {isDark ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <Routes>
            <Route index               element={<PatientDetails currentPatient={currentPatient} setCurrentPatient={setCurrentPatient} />} />
            <Route path="prescription" element={<Prescription   currentPatient={currentPatient} />} />
            <Route path="patients"     element={<ManagePatients setCurrentPatient={setCurrentPatient} />} />
            <Route path="reference"    element={<Reference      currentPatient={currentPatient} />} />
            <Route path="schedule"     element={<MySchedule />} />
            <Route path="profile"      element={<MyProfile />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
