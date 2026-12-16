// client/src/pages/admin/AdminHome.jsx — LIVE DATABASE STATS
import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Users, Calendar, DollarSign, Activity,
  RefreshCw, TrendingUp, UserCheck, UserX,
  Stethoscope, ClipboardList, Loader2,
  ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import api from '../../utils/api';

const fmt = n => `₹${(Number(n)||0).toLocaleString('en-IN')}`;

export default function AdminHome() {
  const navigate = useNavigate();
  const [stats,   setStats]   = useState(null);
  const [logs,    setLogs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, logsRes, aptsRes, finRes] = await Promise.allSettled([
        api.get('/admin/users?limit=1'),
        api.get('/admin/activity-logs?limit=15'),
        api.get('/appointments?limit=1'),
        api.get('/finance/overview'),
      ]);

      const uData = usersRes.status==='fulfilled' ? usersRes.value.data : {};
      const lData = logsRes.status==='fulfilled'  ? logsRes.value.data  : {};
      const aData = aptsRes.status==='fulfilled'  ? aptsRes.value.data  : {};
      const fData = finRes.status==='fulfilled'   ? finRes.value.data   : {};

      setStats({
        totalUsers:    uData.stats?.totalUsers    || 0,
        activeUsers:   uData.stats?.activeUsers   || 0,
        patients:      uData.stats?.patients      || 0,
        doctors:       uData.stats?.doctors       || 0,
        receptionists: uData.stats?.receptionists || 0,
        appointments:  aData.total                || 0,
        totalRevenue:  fData.overview?.totalRevenue   || 0,
        collected:     fData.overview?.totalCollected  || 0,
        pending:       fData.overview?.totalPending    || 0,
        invoices:      fData.overview?.invoiceCount    || 0,
      });
      setLogs(lData.logs || []);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load, refresh]);

  const STAT_CARDS = [
    { label:'Total Users',    value:stats?.totalUsers,    icon:Users,        color:'text-teal-600',   bg:'bg-teal-50 dark:bg-teal-900/20',   sub:`${stats?.activeUsers||0} active`     },
    { label:'Patients',       value:stats?.patients,      icon:Activity,     color:'text-blue-600',   bg:'bg-blue-50 dark:bg-blue-900/20',   sub:`${stats?.doctors||0} doctors`        },
    { label:'Appointments',   value:stats?.appointments,  icon:Calendar,     color:'text-purple-600', bg:'bg-purple-50 dark:bg-purple-900/20',sub:'Total bookings'                     },
    { label:'Total Revenue',  value:fmt(stats?.totalRevenue), icon:DollarSign, color:'text-green-600', bg:'bg-green-50 dark:bg-green-900/20', sub:`${fmt(stats?.collected)} collected` },
  ];

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800 dark:text-white">Dashboard Overview</h1>
          <p className="text-sm text-gray-400 mt-0.5">Live data from database — last refresh just now</p>
        </div>
        <button onClick={() => setRefresh(r => r+1)} disabled={loading}
          className="flex items-center gap-1.5 border border-gray-200 dark:border-gray-600 px-3 py-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {STAT_CARDS.map(({ label, value, icon:Icon, color, bg, sub }, i) => (
          <motion.div key={label}
            initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.07 }}
            className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
            <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-3`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <p className="text-2xl font-extrabold text-gray-800 dark:text-white">
              {loading ? <span className="animate-pulse bg-gray-200 dark:bg-gray-700 rounded h-7 w-16 inline-block" /> : (value ?? '—')}
            </p>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
            <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Detail row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Revenue breakdown */}
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-gray-700 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-teal-500" /> Revenue Summary
          </h3>
          {[
            { label:'Total Billed',   value:fmt(stats?.totalRevenue), color:'text-gray-800 dark:text-white', bg:'bg-teal-50 dark:bg-teal-900/20'   },
            { label:'Collected',      value:fmt(stats?.collected),    color:'text-green-600',                bg:'bg-green-50 dark:bg-green-900/20'  },
            { label:'Pending',        value:fmt(stats?.pending),      color:'text-orange-500',               bg:'bg-orange-50 dark:bg-orange-900/20'},
            { label:'Total Invoices', value:stats?.invoices||0,       color:'text-blue-600',                 bg:'bg-blue-50 dark:bg-blue-900/20'   },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className={`flex items-center justify-between px-3 py-2 ${bg} rounded-xl mb-2`}>
              <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
              <span className={`text-xs font-bold ${color}`}>{loading ? '...' : value}</span>
            </div>
          ))}
        </div>

        {/* User breakdown */}
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-gray-700 dark:text-white mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-teal-500" /> User Breakdown
          </h3>
          {[
            { label:'Patients',       value:stats?.patients,      color:'text-teal-600',   icon:'👤' },
            { label:'Doctors',        value:stats?.doctors,       color:'text-blue-600',   icon:'👨‍⚕️' },
            { label:'Receptionists',  value:stats?.receptionists, color:'text-purple-600', icon:'🧑‍💼' },
            { label:'Active Users',   value:stats?.activeUsers,   color:'text-green-600',  icon:'✅' },
          ].map(({ label, value, color, icon }) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-700 last:border-0">
              <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                <span>{icon}</span> {label}
              </span>
              <span className={`text-sm font-bold ${color}`}>{loading ? '...' : (value ?? 0)}</span>
            </div>
          ))}
        </div>

        {/* Quick links */}
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-gray-700 dark:text-white mb-4 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-teal-500" /> Quick Actions
          </h3>
          {[
            { label:'View All Users',       action:()=>navigate('/admin/users'),        icon:Users,        color:'text-teal-600',  bg:'hover:bg-teal-50 dark:hover:bg-teal-900/20'   },
            { label:'View Appointments',    action:()=>navigate('/admin/appointments'), icon:Calendar,     color:'text-purple-600',bg:'hover:bg-purple-50 dark:hover:bg-purple-900/20'},
            { label:'View Finance',         action:()=>navigate('/admin/finance'),      icon:DollarSign,   color:'text-green-600', bg:'hover:bg-green-50 dark:hover:bg-green-900/20'  },
            { label:'View Inventory',       action:()=>navigate('/admin/inventory'),    icon:Activity,     color:'text-orange-500',bg:'hover:bg-orange-50 dark:hover:bg-orange-900/20'},
          ].map(({ label, action, icon:Icon, color, bg }) => (
            <button key={label} onClick={action} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 ${bg} transition-colors text-left`}>
              <Icon className={`w-4 h-4 ${color}`} /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Activity logs */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <div>
            <h2 className="text-sm font-bold text-gray-800 dark:text-white">Recent Activity</h2>
            <p className="text-xs text-gray-400 mt-0.5">All system events — logins, registrations, changes</p>
          </div>
          <button onClick={() => setRefresh(r => r+1)}
            className="text-xs text-teal-600 dark:text-teal-400 font-semibold hover:underline flex items-center gap-1">
            <RefreshCw className="w-3 h-3" /> Refresh
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold">
                {['User','Activity','Resource','Status','Time'].map(h=>(
                  <th key={h} className="px-5 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                Array.from({length:5}).map((_,i)=>(
                  <tr key={i} className="animate-pulse">
                    {[1,2,3,4,5].map(j=><td key={j} className="px-5 py-3"><div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-24" /></td>)}
                  </tr>
                ))
              ) : logs.length===0 ? (
                <tr><td colSpan={5} className="text-center py-10 text-sm text-gray-400">
                  No activity logs yet. They appear as users log in and perform actions.
                </td></tr>
              ) : logs.map((log, i) => (
                <tr key={log._id||i} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-700 dark:text-teal-400 text-xs font-bold">
                        {(log.userName||log.userEmail||'U')[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-800 dark:text-white">{log.userName||'—'}</p>
                        <p className="text-xs text-gray-400 truncate max-w-[120px]">{log.userEmail}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-xs font-medium text-gray-700 dark:text-gray-300">{log.activity}</p>
                    <p className="text-xs text-gray-400 truncate max-w-[150px]">{log.description}</p>
                  </td>
                  <td className="px-5 py-3 text-xs text-gray-500 dark:text-gray-400">{log.resource||'—'}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${
                      log.status==='success'?'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400':
                      log.status==='failed' ?'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400':
                      'bg-yellow-100 text-yellow-700'
                    }`}>{log.status||'—'}</span>
                  </td>
                  <td className="px-5 py-3 text-xs text-gray-400 whitespace-nowrap">
                    {log.createdAt ? new Date(log.createdAt).toLocaleString('en-IN',{
                      day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:true
                    }) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
