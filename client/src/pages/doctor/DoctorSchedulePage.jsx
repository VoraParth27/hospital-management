// client/src/pages/doctor/DoctorSchedulePage.jsx — FIXED WITH DATABASE
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, ChevronLeft, ChevronRight, Clock, Calendar, X, Loader2, Trash2, RefreshCw } from 'lucide-react';
import http from '../../utils/api';
import toast from 'react-hot-toast';

const DAYS  = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const TIMES = [];
for (let h = 7; h <= 20; h++) {
  for (const m of ['00','30']) {
    const ampm = h < 12 ? 'AM' : 'PM';
    const h12  = h > 12 ? h - 12 : h === 0 ? 12 : h;
    TIMES.push(`${String(h12).padStart(2,'0')}:${m} ${ampm}`);
  }
}

// Local calendar-day key (YYYY-MM-DD) — deliberately NOT date.toISOString(),
// which converts to UTC first and can silently roll the date backward or
// forward a day depending on the user's timezone and time of day.
const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

export default function DoctorSchedulePage() {
  const [view,      setView]      = useState('day');
  const [date,      setDate]      = useState(new Date());
  const [slots,     setSlots]     = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [deleting,  setDeleting]  = useState(null);
  const [slotForm,  setSlotForm]  = useState({
    startTime: '09:00 AM', endTime: '05:00 PM',
    maxPatients: 20, days: [], isRecurring: false,
  });

  useEffect(() => { fetchSlots(); }, [date]); // eslint-disable-line

  const fetchSlots = async () => {
    setLoading(true);
    try {
      const { data } = await http.get('/doctors/slots', { params: { date: dateKey(date) } });
      if (data.success) setSlots(data.slots || []);
    } catch (err) {
      console.error('fetchSlots:', err.message);
    }
    setLoading(false);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      const payload = {
        ...slotForm,
        date: dateKey(date),
      };
      const { data } = await http.post('/doctors/slots', payload);
      if (data.success) {
        setShowModal(false);
        setSlotForm({ startTime:'09:00 AM', endTime:'05:00 PM', maxPatients:20, days:[], isRecurring:false });
        toast.success('Slot created!');
        fetchSlots(); // re-fetch so recurring-slot matching is applied consistently, same as any other load
      } else {
        toast.error(data.message || 'Failed to create slot');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create slot');
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    setDeleting(id);
    try {
      await http.delete(`/doctors/slots/${id}`);
      setSlots(s => s.filter(x => x._id !== id));
      toast.success('Slot removed');
    } catch {
      toast.error('Delete failed');
    }
    setDeleting(null);
  };

  const prevDay  = () => { const d = new Date(date); d.setDate(d.getDate()-1); setDate(d); };
  const nextDay  = () => { const d = new Date(date); d.setDate(d.getDate()+1); setDate(d); };
  const goToday  = () => setDate(new Date());

  const dateStr    = date.toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
  const dateInput  = date.toISOString().split('T')[0];
  const timeNow    = new Date().toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', hour12:true });
  const availability = slots.reduce((acc, s) => acc + (s.maxPatients - (s.booked || 0)), 0);

  return (
    <div className="p-4">

      {/* Header */}
      <div className="bg-teal-600 text-white px-5 py-3 rounded-t-xl flex items-center justify-between">
        <h2 className="text-sm font-bold">Availability Management</h2>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <Clock className="w-3.5 h-3.5" />
            <span>{timeNow}</span>
          </div>
          {slots.length > 0 && (
            <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">
              {availability} slots available
            </span>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-t-0 border-gray-200 px-4 py-3 flex items-center justify-between">
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors">
          <Plus className="w-3.5 h-3.5" /> Create Slots
        </button>
        <div className="flex items-center gap-2">
          <button onClick={fetchSlots} disabled={loading}
            className="flex items-center gap-1 text-xs border border-gray-200 px-2.5 py-1.5 rounded-lg hover:bg-gray-50 text-gray-500 transition-colors">
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <div className="flex gap-1">
            {['Day View','Week View'].map(v => (
              <button key={v} onClick={() => setView(v.split(' ')[0].toLowerCase())}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${
                  view === v.split(' ')[0].toLowerCase()
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}>
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Date Navigation */}
      <div className="bg-white border border-t-0 border-gray-200 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <input type="date" value={dateInput}
            onChange={e => setDate(new Date(e.target.value + 'T00:00:00'))}
            className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-400"
          />
          <span className="text-sm font-semibold text-gray-700">{dateStr}</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={prevDay}
            className="w-7 h-7 border border-gray-200 rounded flex items-center justify-center hover:bg-gray-50 transition-colors">
            <ChevronLeft className="w-3.5 h-3.5 text-gray-600" />
          </button>
          <button onClick={goToday}
            className="text-xs font-semibold border border-teal-200 text-teal-600 px-3 py-1.5 rounded-lg hover:bg-teal-50 transition-colors">
            Today
          </button>
          <button onClick={nextDay}
            className="w-7 h-7 border border-gray-200 rounded flex items-center justify-center hover:bg-gray-50 transition-colors">
            <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Slots header */}
      <div className="bg-teal-600 text-white px-4 py-2 text-xs font-bold">
        {loading ? 'Loading...' : slots.length === 0
          ? 'No Availability Blocks'
          : `${slots.length} Availability Block${slots.length > 1 ? 's' : ''}`
        }
      </div>

      {/* Slots content */}
      <div className="bg-white border border-t-0 border-gray-200 rounded-b-xl min-h-40">
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-2 text-gray-400">
            <Loader2 className="w-5 h-5 animate-spin text-teal-500" />
            <span className="text-sm">Loading slots...</span>
          </div>
        ) : slots.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-300">
            <Calendar className="w-12 h-12 mb-3" />
            <p className="text-sm font-medium text-gray-400">No slots created for this day</p>
            <p className="text-xs text-gray-300 mt-1">Click "Create Slots" to add availability</p>
            <button onClick={() => setShowModal(true)}
              className="mt-3 bg-teal-600 text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors">
              + Create Slots
            </button>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {slots.map((slot, i) => {
              const available = slot.maxPatients - (slot.booked || 0);
              const pct       = Math.round(((slot.booked || 0) / slot.maxPatients) * 100);
              return (
                <motion.div key={slot._id || i}
                  initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }}
                  transition={{ delay: i * 0.06 }}
                  className="border border-teal-200 bg-teal-50 rounded-xl p-4"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="text-sm font-bold text-teal-700">
                        {slot.startTime} — {slot.endTime}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {slot.booked || 0} booked · {available} available · max {slot.maxPatients}
                        {slot.isRecurring && <span className="ml-2 text-teal-600 font-medium">• Recurring</span>}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        available === 0
                          ? 'bg-red-100 text-red-600'
                          : available < 5
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {available === 0 ? 'Full' : available < 5 ? 'Almost Full' : 'Available'}
                      </span>
                      <button onClick={() => handleDelete(slot._id)} disabled={deleting === slot._id}
                        className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40">
                        {deleting === slot._id
                          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          : <Trash2 className="w-3.5 h-3.5" />
                        }
                      </button>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-white rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${
                        pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-yellow-500' : 'bg-teal-500'
                      }`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1 text-right">{pct}% booked</p>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Create Slot Modal ── */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div initial={{scale:0.95,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:0.95,opacity:0}}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-5 border-b border-gray-100">
                <h3 className="text-base font-bold text-gray-800">Create Availability Slot</h3>
                <button onClick={() => setShowModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Start Time</label>
                    <select value={slotForm.startTime}
                      onChange={e => setSlotForm(f => ({ ...f, startTime: e.target.value }))}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer">
                      {TIMES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">End Time</label>
                    <select value={slotForm.endTime}
                      onChange={e => setSlotForm(f => ({ ...f, endTime: e.target.value }))}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer">
                      {TIMES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Max Patients</label>
                  <input type="number" min={1} max={100} value={slotForm.maxPatients}
                    onChange={e => setSlotForm(f => ({ ...f, maxPatients: Number(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-2">Repeat on Days (optional)</label>
                  <div className="flex flex-wrap gap-2">
                    {DAYS.map(d => (
                      <button key={d}
                        onClick={() => setSlotForm(f => ({
                          ...f,
                          days: f.days.includes(d) ? f.days.filter(x => x !== d) : [...f.days, d],
                        }))}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full border transition-colors ${
                          slotForm.days.includes(d)
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}>
                        {d.slice(0, 3)}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={slotForm.isRecurring}
                    onChange={e => setSlotForm(f => ({ ...f, isRecurring: e.target.checked }))}
                    className="w-4 h-4 accent-teal-600"
                  />
                  <span className="text-sm text-gray-700">Recurring weekly</span>
                </label>
              </div>

              <div className="flex gap-3 p-5 border-t border-gray-100">
                <button onClick={handleCreate} disabled={saving}
                  className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-60 transition-colors">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {saving ? 'Creating...' : 'Create Slot'}
                </button>
                <button onClick={() => setShowModal(false)}
                  className="flex-1 border border-gray-200 text-gray-600 font-semibold py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
