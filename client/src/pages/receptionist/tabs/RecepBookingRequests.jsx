// client/src/pages/receptionist/tabs/RecepBookingRequests.jsx
import { useState, useEffect } from 'react';
import { RefreshCw, Phone, CheckCircle, X, Calendar, Clock, MapPin, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import api from '../../../utils/api';
import toast from 'react-hot-toast';

const FILTERS = ['All','Pending','Contacted','Confirmed','Cancelled'];

const TIME_MAP = {
  morning:   'Morning (9 AM - 12 PM)',
  afternoon: 'Afternoon (12 PM - 4 PM)',
  evening:   'Evening (4 PM - 7 PM)',
};

const STATUS_BADGE = {
  pending:   'bg-yellow-100 text-yellow-700 border-yellow-200',
  contacted: 'bg-blue-100 text-blue-700 border-blue-200',
  confirmed: 'bg-green-100 text-green-700 border-green-200',
  cancelled: 'bg-red-100 text-red-600 border-red-200',
};

export default function RecepBookingRequests() {
  const [requests, setRequests]   = useState([]);
  const [loading,  setLoading]    = useState(true);
  const [filter,   setFilter]     = useState('Pending');
  const [expanded, setExpanded]   = useState(null);
  const [saving,   setSaving]     = useState(null);

  useEffect(() => { fetchRequests(); }, []);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/appointments?limit=100');
      // Filter for public bookings
      const all = (data.appointments || []).filter(a => a.source === 'public-website' || a.referenceNumber?.startsWith('KRC'));
      setRequests(all);
    } catch { toast.error('Failed to load requests'); }
    setLoading(false);
  };

  const updateStatus = async (id, status) => {
    setSaving(id + status);
    try {
      await api.put(`/appointments/${id}`, { status });
      setRequests(r => r.map(x => x._id === id ? { ...x, status } : x));
      toast.success(`Marked as ${status}`);
    } catch { toast.error('Update failed'); }
    setSaving(null);
  };

  const filteredReqs = requests.filter(r =>
    filter === 'All' || r.status?.toLowerCase() === filter.toLowerCase() ||
    (filter === 'Confirmed' && r.status === 'approved')
  );

  const timeAgo = (date) => {
    if (!date) return '—';
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1)  return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)  return `${hrs}h ago`;
    return `${Math.floor(hrs/24)}d ago`;
  };

  return (
    <div className="h-full overflow-y-auto bg-gray-50 dark:bg-gray-900 p-5">
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h1 className="text-lg font-bold text-gray-800 dark:text-white">Website Booking Requests</h1>
          <p className="text-xs text-gray-400 mt-0.5">Manage appointment requests from the public booking form</p>
        </div>
        <button onClick={fetchRequests}
          className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 mb-5">
        {FILTERS.map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
              filter === f
                ? 'bg-teal-600 text-white'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}>
            {f === 'Pending'   && <span className="w-2 h-2 rounded-full bg-yellow-400" />}
            {f === 'Contacted' && <span className="w-2 h-2 rounded-full bg-blue-400" />}
            {f === 'Confirmed' && <span className="w-2 h-2 rounded-full bg-green-400" />}
            {f === 'Cancelled' && <span className="w-2 h-2 rounded-full bg-red-400" />}
            {f}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-teal-500" /></div>
      ) : filteredReqs.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
          <Calendar className="w-10 h-10 text-gray-200 mx-auto mb-2" />
          <p className="text-sm text-gray-400">No {filter.toLowerCase()} requests found</p>
        </div>
      ) : (
        <div className="space-y-px bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden">
          {filteredReqs.map((req, i) => (
            <div key={req._id||i} className="border-b border-gray-100 dark:border-gray-700 last:border-0">
              {/* Main row */}
              <div className="px-5 py-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center text-gray-600 dark:text-gray-300 text-sm font-bold flex-shrink-0 mt-0.5">
                      {(req.patientName||'P')[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-800 dark:text-white">{req.patientName || '—'}</p>
                      <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" /> {req.phone || '—'}
                      </p>
                      <div className="flex items-center gap-4 mt-1.5">
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {req.date ? new Date(req.date).toLocaleDateString('en-IN', {weekday:'short',day:'numeric',month:'long',year:'numeric'}) : '—'}
                        </span>
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {TIME_MAP[req.preferredTime] || req.preferredTime || '—'}
                        </span>
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {req.department || '—'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-1.5">Ref: <span className="font-mono font-semibold text-gray-600 dark:text-gray-400">{req.referenceNumber || '—'}</span></p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border capitalize ${STATUS_BADGE[req.status] || 'bg-gray-100 text-gray-500 border-gray-200'}`}>
                      {req.status || 'pending'}
                    </span>
                    <span className="text-xs text-gray-400">{timeAgo(req.createdAt)}</span>
                    <button onClick={() => setExpanded(expanded === req._id ? null : req._id)}
                      className="text-xs text-teal-600 dark:text-teal-400 flex items-center gap-1 hover:underline">
                      {expanded === req._id ? <><ChevronUp className="w-3 h-3" /> Hide Actions</> : <><ChevronDown className="w-3 h-3" /> Show Actions</>}
                    </button>
                  </div>
                </div>
              </div>

              {/* Expanded actions */}
              {expanded === req._id && (
                <div className="px-5 pb-4 border-t border-gray-50 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  {req.reason && (
                    <div className="pt-3 pb-3">
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Reason for Visit:</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{req.reason}</p>
                    </div>
                  )}
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    <a href={`tel:${req.phone}`}
                      className="flex items-center gap-1.5 bg-green-500 hover:bg-green-600 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors">
                      <Phone className="w-3.5 h-3.5" /> Call Patient
                    </a>
                    <button onClick={() => updateStatus(req._id, 'contacted')} disabled={saving === req._id+'contacted'}
                      className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors disabled:opacity-60">
                      {saving === req._id+'contacted' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Phone className="w-3.5 h-3.5" />}
                      Mark as Contacted
                    </button>
                    <button onClick={() => updateStatus(req._id, 'approved')} disabled={saving === req._id+'approved'}
                      className="flex items-center gap-1.5 bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors disabled:opacity-60">
                      {saving === req._id+'approved' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                      Confirm
                    </button>
                    <button onClick={() => updateStatus(req._id, 'cancelled')} disabled={saving === req._id+'cancelled'}
                      className="flex items-center gap-1.5 bg-red-400 hover:bg-red-500 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors disabled:opacity-60">
                      {saving === req._id+'cancelled' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                      Cancel
                    </button>
                    <button onClick={() => updateStatus(req._id, 'approved')}
                      className="flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors">
                      <Calendar className="w-3.5 h-3.5" /> Book Appointment
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
