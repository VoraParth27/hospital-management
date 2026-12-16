// client/src/pages/patient/PatientDashboard.jsx — LIVE DB DATA
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LogOut, Sun, Moon, Calendar, FileText,
  User, Clock, Plus, RefreshCw, Loader2, Download,
  Shield, Activity, Phone, Mail, MapPin, Menu, X,
} from 'lucide-react';
import { useAuth }  from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../utils/api';
import { AnimatePresence } from 'framer-motion';
import BookAppointmentModal from '../../components/appointment/BookAppointmentModal';
import PatientReview from './PatientReview';
import { downloadInvoicePdf } from '../../utils/invoicePdf';
import toast from 'react-hot-toast';

const fmt = n => `₹${(Number(n)||0).toLocaleString('en-IN')}`;

const STATUS_COLOR = {
  pending:      'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  approved:     'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  'in-progress':'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
  completed:    'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  cancelled:    'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
};

export default function PatientDashboard() {
  const { user, logout }   = useAuth();
  const { isDark, toggle } = useTheme();
  const navigate  = useNavigate();

  const [apts,       setApts]       = useState([]);
  const [invoices,   setInvoices]   = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [booking,    setBooking]    = useState(false);
  const [activeTab,  setActiveTab]  = useState('overview');
  const [cancelling, setCancelling] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [aptsRes, invRes] = await Promise.allSettled([
        api.get('/appointments/my'),
        api.get('/finance/invoices/my'),
      ]);
      if (aptsRes.status === 'fulfilled') {
        setApts(aptsRes.value.data.appointments || []);
      }
      if (invRes.status === 'fulfilled') {
        setInvoices(invRes.value.data.invoices || []);
      }
    } catch {}
    setLoading(false);
  };

  const cancelAppointment = async (id) => {
    if (!window.confirm('Cancel this appointment?')) return;
    setCancelling(id);
    try {
      await api.put(`/appointments/${id}/cancel`, { reason: 'Cancelled by patient' });
      toast.success('Appointment cancelled');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel appointment');
    }
    setCancelling(null);
  };

  const handleDownloadInvoice = async (invoice) => {
    try {
      let hospital = {};
      try {
        const { data } = await api.get('/admin/settings');
        hospital = data.settings || {};
      } catch { /* fall back to default letterhead if this fails */ }
      downloadInvoicePdf(invoice, hospital);
    } catch {
      toast.error('Could not generate the PDF');
    }
  };

  const handleLogout = () => { logout(); navigate('/login', { replace:true }); };

  const upcomingApts  = apts.filter(a => ['pending','approved'].includes(a.status||''));
  const completedApts = apts.filter(a => a.status === 'completed');
  const totalPaid     = invoices.reduce((s,i) => s + (i.paidAmount||0), 0);
  const totalDue      = invoices.reduce((s,i) => s + (i.dueAmount||0),  0);

  const TABS = [
    { id:'overview',       label:'Overview'      },
    { id:'appointments',   label:'Appointments'  },
    { id:'billing',        label:'My Bills'      },
    { id:'review',         label:'Write a Review'},
    { id:'profile',        label:'My Profile'    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMobileNavOpen(o => !o)}
              className="sm:hidden p-2 -ml-1 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
              aria-label="Toggle navigation menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo.jpeg" alt="KrushnamCare logo" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
              <span className="text-sm font-bold text-gray-900 dark:text-white hidden xs:inline">KrushnamCare</span>
            </Link>
          </div>

          {/* Tabs — desktop only */}
          <nav className="hidden sm:flex items-center gap-0.5">
            {TABS.map(({ id, label }) => (
              <button key={id} onClick={() => setActiveTab(id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab===id
                    ? 'bg-brand-navy text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}>
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <button onClick={toggle} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700">
              {isDark ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button onClick={fetchAll} className="hidden xs:inline-flex p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700">
              <RefreshCw className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-700 dark:text-teal-400 font-bold text-sm flex-shrink-0">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <button onClick={handleLogout}
              className="flex items-center gap-1 text-xs text-red-500 border border-red-200 dark:border-red-800 px-2.5 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile tab drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="sm:hidden border-t border-gray-100 dark:border-gray-700 overflow-hidden"
            >
              <div className="flex flex-col p-2">
                {TABS.map(({ id, label }) => (
                  <button key={id}
                    onClick={() => { setActiveTab(id); setMobileNavOpen(false); }}
                    className={`text-left px-4 py-3 rounded-lg text-sm font-semibold transition-colors ${
                      activeTab===id
                        ? 'bg-brand-navy text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}>
                    {label}
                  </button>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6">

        {/* ── OVERVIEW TAB ── */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Welcome banner */}
            <div className="bg-gradient-to-r from-brand-navy to-brand-blue rounded-2xl p-6 text-white">
              <h1 className="text-xl font-bold mb-1">Hello, {user?.name?.split(' ')[0]}! 👋</h1>
              <p className="text-blue-100 text-sm mb-4">Welcome to your health portal.</p>
              <button onClick={() => setBooking(true)}
                className="bg-white text-brand-navy font-bold text-sm px-5 py-2.5 rounded-xl hover:bg-brand-sky transition-colors flex items-center gap-2 w-fit">
                <Plus className="w-4 h-4" /> Book Appointment
              </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label:'Total Appointments', value:apts.length,        icon:Calendar,  color:'text-teal-600'   },
                { label:'Upcoming',           value:upcomingApts.length, icon:Clock,     color:'text-blue-600'   },
                { label:'Completed',          value:completedApts.length,icon:FileText,  color:'text-green-600'  },
                { label:'Amount Due',         value:fmt(totalDue),       icon:Shield,    color:'text-orange-500' },
              ].map(({ label, value, icon:Icon, color }) => (
                <div key={label} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 text-center">
                  <Icon className={`w-6 h-6 ${color} mx-auto mb-2`} />
                  <p className="text-xl font-extrabold text-gray-800 dark:text-white">{loading ? '...' : value}</p>
                  <p className="text-xs text-gray-400">{label}</p>
                </div>
              ))}
            </div>

            {/* Recent appointments */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                <h2 className="text-sm font-bold text-gray-800 dark:text-white">Recent Appointments</h2>
                <button onClick={() => setActiveTab('appointments')} className="text-xs text-teal-600 dark:text-teal-400 font-semibold hover:underline">View all</button>
              </div>
              {loading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-teal-500" /></div>
              ) : apts.length === 0 ? (
                <div className="text-center py-10">
                  <Calendar className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                  <p className="text-sm text-gray-400">No appointments yet</p>
                  <button onClick={() => setBooking(true)} className="text-teal-600 text-sm font-semibold hover:underline mt-1">Book your first appointment</button>
                </div>
              ) : (
                <div className="divide-y divide-gray-50 dark:divide-gray-700">
                  {apts.slice(0,4).map((a, i) => (
                    <div key={a._id||i} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <div>
                        <p className="text-sm font-semibold text-gray-800 dark:text-white">{a.department || 'Consultation'}</p>
                        <p className="text-xs text-gray-400">
                          {a.date ? new Date(a.date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '—'}
                          {a.preferredTime ? ` · ${a.preferredTime}` : ''}
                        </p>
                        {a.referenceNumber && <p className="text-xs font-mono text-teal-600 mt-0.5">{a.referenceNumber}</p>}
                      </div>
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${STATUS_COLOR[a.status]||'bg-gray-100 text-gray-500'}`}>
                        {a.status||'pending'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── APPOINTMENTS TAB ── */}
        {activeTab === 'appointments' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-800 dark:text-white">My Appointments</h2>
              <div className="flex gap-2">
                <button onClick={fetchAll} className="flex items-center gap-1.5 text-xs border border-gray-200 dark:border-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400">
                  <RefreshCw className="w-3 h-3" /> Refresh
                </button>
                <button onClick={() => setBooking(true)}
                  className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors">
                  <Plus className="w-3.5 h-3.5" /> New Appointment
                </button>
              </div>
            </div>

            {loading ? <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-teal-500" /></div>
            : apts.length === 0 ? (
              <div className="text-center py-16 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl">
                <Calendar className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">No appointments found</p>
                <button onClick={() => setBooking(true)} className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors">
                  Book Appointment
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {apts.map((a, i) => (
                  <motion.div key={a._id||i} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}}
                    className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-900/20 flex items-center justify-center flex-shrink-0">
                          <Calendar className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-800 dark:text-white">{a.department || 'Consultation'}</p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {a.date ? new Date(a.date).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'long',year:'numeric'}) : '—'}
                          </p>
                          <p className="text-xs text-gray-400 capitalize mt-0.5">{a.preferredTime ? `${a.preferredTime} session` : ''}</p>
                          {a.doctorName && <p className="text-xs text-teal-600 dark:text-teal-400 font-medium mt-0.5">{a.doctorName}</p>}
                          {a.reason && <p className="text-xs text-gray-500 mt-1">Reason: {a.reason}</p>}
                          {a.referenceNumber && <p className="text-xs font-mono text-gray-400 mt-1">Ref: {a.referenceNumber}</p>}
                        </div>
                      </div>
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize flex-shrink-0 ${STATUS_COLOR[a.status]||'bg-gray-100 text-gray-500'}`}>
                        {a.status||'pending'}
                      </span>
                    </div>
                    {['pending','approved'].includes(a.status) && (
                      <div className="flex justify-end mt-3 pt-3 border-t border-gray-50 dark:border-gray-700">
                        <button
                          onClick={() => cancelAppointment(a._id)}
                          disabled={cancelling === a._id}
                          className="text-xs font-semibold text-red-500 hover:text-red-600 disabled:opacity-50">
                          {cancelling === a._id ? 'Cancelling...' : 'Cancel Appointment'}
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── WRITE A REVIEW TAB ── */}
        {activeTab === 'review' && (
          <div className="-mx-4">
            <PatientReview />
          </div>
        )}

        {/* ── BILLING TAB ── */}
        {activeTab === 'billing' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-800 dark:text-white">My Bills & Invoices</h2>
              <button onClick={fetchAll} className="flex items-center gap-1.5 text-xs border border-gray-200 dark:border-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400">
                <RefreshCw className="w-3 h-3" /> Refresh
              </button>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label:'Total Billed', value:fmt(invoices.reduce((s,i)=>s+(i.totalAmount||0),0)), color:'text-gray-800 dark:text-white' },
                { label:'Paid',         value:fmt(totalPaid), color:'text-green-600' },
                { label:'Due',          value:fmt(totalDue),  color:'text-red-500'   },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 text-center">
                  <p className={`text-lg font-extrabold ${color}`}>{value}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{label}</p>
                </div>
              ))}
            </div>

            {loading ? <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-teal-500" /></div>
            : invoices.length === 0 ? (
              <div className="text-center py-12 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl">
                <FileText className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400">No invoices found</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden overflow-x-auto">
                <table className="w-full min-w-[560px]">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-700/50 text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold">
                      {['Invoice','Date','Total','Paid','Due','Status',''].map(h=>(
                        <th key={h} className="px-4 py-3 text-left">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
                    {invoices.map((inv, i) => (
                      <tr key={inv._id||i} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                        <td className="px-4 py-3 text-xs font-mono font-bold text-teal-600">#{inv.invoiceNumber}</td>
                        <td className="px-4 py-3 text-xs text-gray-500">{inv.createdAt?new Date(inv.createdAt).toLocaleDateString('en-IN'):'—'}</td>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-800 dark:text-white">{fmt(inv.totalAmount)}</td>
                        <td className="px-4 py-3 text-sm text-green-600 font-semibold">{fmt(inv.paidAmount)}</td>
                        <td className="px-4 py-3 text-sm text-orange-500 font-semibold">{fmt(inv.dueAmount)}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${
                            ['paid','fully paid'].includes((inv.status||'').toLowerCase()) ? 'bg-green-100 text-green-700'
                            :['partial','partially paid'].includes((inv.status||'').toLowerCase()) ? 'bg-purple-100 text-purple-700'
                            :'bg-red-100 text-red-600'
                          }`}>{inv.status||'pending'}</span>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => handleDownloadInvoice(inv)}
                            className="flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700">
                            <Download className="w-3.5 h-3.5" /> PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── PROFILE TAB ── */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-gray-800 dark:text-white">My Profile</h2>
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6">
              <div className="flex items-center gap-4 mb-6 pb-5 border-b border-gray-100 dark:border-gray-700">
                <div className="w-16 h-16 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-700 dark:text-teal-400 text-2xl font-bold flex-shrink-0">
                  {user?.name?.[0]?.toUpperCase()}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800 dark:text-white">{user?.name}</h3>
                  <p className="text-sm text-teal-600 dark:text-teal-400 font-semibold capitalize">{user?.role}</p>
                  {user?.patientId && <p className="text-xs text-gray-400 font-mono mt-0.5">{user.patientId}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  { label:'Email',        value:user?.email,      icon:Mail    },
                  { label:'Phone',        value:user?.phone,      icon:Phone   },
                  { label:'Gender',       value:user?.gender,     icon:User    },
                  { label:'Blood Group',  value:user?.bloodGroup, icon:Activity},
                  { label:'Date of Birth',value:user?.dateOfBirth?new Date(user.dateOfBirth+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'}):null, icon:Calendar },
                  { label:'City',         value:user?.address?.city||user?.city, icon:MapPin },
                ].map(({ label, value, icon:Icon }) => value ? (
                  <div key={label} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <Icon className="w-3 h-3 text-teal-500" />
                      <p className="text-xs text-gray-400">{label}</p>
                    </div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-white capitalize">{value}</p>
                  </div>
                ) : null)}
              </div>

              {/* Medical history */}
              {user?.medicalHistory && (
                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                  <h4 className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-3">Medical History</h4>
                  <div className="space-y-2">
                    {[
                      { label:'Drug Allergies',    value:user.medicalHistory.drugAllergies     },
                      { label:'General Allergies', value:user.medicalHistory.generalAllergies  },
                      { label:'Current Medications',value:user.medicalHistory.currentMedication},
                      { label:'Past History',      value:user.medicalHistory.pastMedicalHistory ? [user.medicalHistory.pastMedicalHistory] : [] },
                    ].map(({ label, value }) => {
                      const tags = Array.isArray(value) ? value : (value ? [value] : []);
                      return tags.length > 0 ? (
                        <div key={label} className="flex items-start gap-3">
                          <span className="text-xs text-gray-400 w-36 flex-shrink-0 pt-0.5">{label}:</span>
                          <div className="flex flex-wrap gap-1">
                            {tags.map((t,i) => <span key={i} className="text-xs bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full">{t}</span>)}
                          </div>
                        </div>
                      ) : null;
                    })}
                  </div>
                </div>
              )}

              {/* Insurance */}
              {user?.insurance?.policyNumber && (
                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                  <h4 className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-3">
                    <Shield className="w-3.5 h-3.5 inline mr-1 text-teal-500" /> Insurance
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      ['Policy No.',   user.insurance.policyNumber],
                      ['ABHA No.',     user.insurance.abhaNumber],
                      ['TPA',          user.insurance.companyTPA],
                      ['Sum Insured',  user.insurance.sumInsured ? `₹${user.insurance.sumInsured.toLocaleString('en-IN')}` : '—'],
                    ].map(([l,v]) => v ? (
                      <div key={l} className="flex justify-between py-1 border-b border-gray-50 dark:border-gray-700">
                        <span className="text-gray-400">{l}</span>
                        <span className="font-semibold text-gray-700 dark:text-gray-300">{v}</span>
                      </div>
                    ) : null)}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {booking && <BookAppointmentModal onClose={() => setBooking(false)} />}
      </AnimatePresence>
    </div>
  );
}
