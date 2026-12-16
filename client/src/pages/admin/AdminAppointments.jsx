import { useState, useEffect } from 'react';
import { Search, Filter, Loader2, ChevronDown } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { StatusBadge } from '../../components/common/WhatsAppButton';

const STATUS_OPTIONS = ['all', 'pending', 'approved', 'cancelled', 'completed'];

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [updating,     setUpdating]     = useState(null);

  useEffect(() => { fetchAppointments(); }, [statusFilter]);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const params = { limit: 50 };
      if (statusFilter !== 'all') params.status = statusFilter;
      const { data } = await api.get('/appointments', { params });
      setAppointments(data.appointments || []);
    } catch { toast.error('Failed to load appointments'); }
    finally { setLoading(false); }
  };

  const updateStatus = async (id, status) => {
    setUpdating(id);
    try {
      await api.put(`/appointments/${id}/status`, { status });
      toast.success(`Appointment ${status}`);
      setAppointments(prev => prev.map(a => a._id === id ? { ...a, status } : a));
    } catch { toast.error('Update failed'); }
    finally { setUpdating(null); }
  };

  const filtered = appointments.filter(a => {
    const q = search.toLowerCase();
    return !search || (
      a.patient?.name?.toLowerCase().includes(q) ||
      a.patientName?.toLowerCase().includes(q) ||
      a.doctor?.name?.toLowerCase().includes(q) ||
      a.doctorName?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">Appointments</h1>
        <p className="text-gray-500 text-sm mt-0.5 dark:text-gray-400">{appointments.length} total appointments</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by patient or doctor..." className="input-field pl-10 py-2.5" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="input-field py-2.5 max-w-[160px] capitalize cursor-pointer">
          {STATUS_OPTIONS.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-left dark:bg-gray-700/50 dark:border-gray-700">
                {['Patient','Doctor','Date & Time','Reason','Status','Actions'].map(h => (
                  <th key={h} className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wide dark:text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-teal-600" />
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">No appointments found</td></tr>
              ) : filtered.map(a => (
                <tr key={a._id} className="hover:bg-gray-50 transition-colors dark:hover:bg-gray-700">
                  <td className="px-5 py-4">
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">{a.patient?.name || a.patientName || '—'}</p>
                    <p className="text-xs text-gray-400">{a.patient?.email || a.phone || a.email}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">{a.doctor?.name || a.doctorName || '—'}</p>
                    <p className="text-xs text-gray-400">{a.doctor?.specialty || a.department}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">
                      {a.date ? new Date(a.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '—'}
                    </p>
                    <p className="text-xs text-gray-400">{a.timeSlot}</p>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-500 max-w-[160px] truncate dark:text-gray-400">{a.reason || '—'}</td>
                  <td className="px-5 py-4"><StatusBadge status={a.status} /></td>
                  <td className="px-5 py-4">
                    {updating === a._id ? (
                      <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                    ) : (
                      <select value={a.status}
                        onChange={e => updateStatus(a._id, e.target.value)}
                        className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer capitalize dark:border-gray-700">
                        {STATUS_OPTIONS.filter(s => s !== 'all').map(s => (
                          <option key={s} value={s} className="capitalize">{s}</option>
                        ))}
                      </select>
                    )}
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
