// client/src/pages/receptionist/tabs/RecepAppointments.jsx
import { useState, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight, RefreshCw, Plus, Search, Filter, Clock, User, Stethoscope } from 'lucide-react';
import api from '../../../utils/api';
import toast from 'react-hot-toast';

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export default function RecepAppointments() {
  const today   = new Date();
  const [calYear,  setCalYear]  = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState(today);
  const [fromDate, setFromDate] = useState(today.toISOString().split('T')[0]);
  const [toDate,   setToDate]   = useState(today.toISOString().split('T')[0]);
  const [apts,     setApts]     = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [search,   setSearch]   = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [schedForm, setSchedForm] = useState({ patientName:'', phone:'', department:'', date:today.toISOString().split('T')[0], preferredTime:'morning', reason:'', doctorName:'' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchApts(); }, [selected]); // eslint-disable-line

  const fetchApts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/appointments?limit=50`);
      const all = data.appointments || [];
      const selectedStr = selected.toDateString();
      const filtered = all.filter(a => {
        if (!a.date && !a.createdAt) return false;
        return new Date(a.date || a.createdAt).toDateString() === selectedStr;
      });
      setApts(filtered);
    } catch {}
    setLoading(false);
  };

  const prevMonth = () => {
    if (calMonth === 0) { setCalYear(y => y-1); setCalMonth(11); }
    else setCalMonth(m => m-1);
  };
  const nextMonth = () => {
    if (calMonth === 11) { setCalYear(y => y+1); setCalMonth(0); }
    else setCalMonth(m => m+1);
  };

  const selectDay = (day) => {
    const d = new Date(calYear, calMonth, day);
    setSelected(d);
    setFromDate(d.toISOString().split('T')[0]);
    setToDate(d.toISOString().split('T')[0]);
  };

  const daysInMonth = getDaysInMonth(calYear, calMonth);
  const firstDay    = getFirstDayOfMonth(calYear, calMonth);

  const formatSelectedDate = (d) => {
    return d.toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'long', year:'numeric' });
  };

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!schedForm.patientName || !schedForm.phone || !schedForm.department) { toast.error('Patient name, phone and department required'); return; }
    setSaving(true);
    try {
      const refNo = 'KRC' + Date.now();
      await api.post('/appointments/public', { ...schedForm, patientName:schedForm.patientName, referenceNumber:refNo });
      toast.success('Appointment scheduled!');
      setShowSchedule(false);
      setSchedForm({ patientName:'', phone:'', department:'', date:today.toISOString().split('T')[0], preferredTime:'morning', reason:'', doctorName:'' });
      fetchApts();
    } catch { toast.error('Failed to schedule'); }
    setSaving(false);
  };

  const filtered = apts.filter(a =>
    (statusFilter === 'all' || (a.status||'pending') === statusFilter) &&
    (!search || (a.patientName||a.patient?.name||'').toLowerCase().includes(search.toLowerCase()) ||
    (a.department||'').toLowerCase().includes(search.toLowerCase()))
  );

  const STATUS_COLOR = {
    pending:   'bg-yellow-100 text-yellow-700 border-yellow-200',
    approved:  'bg-blue-100 text-blue-700 border-blue-200',
    completed: 'bg-green-100 text-green-700 border-green-200',
    cancelled: 'bg-red-100 text-red-600 border-red-200',
  };

  const DEPTS = ['Cardiology','Neurology','Orthopedics','Pediatrics','General Medicine','Gynecology','Dermatology','Ophthalmology'];

  return (
    <div className="flex h-full">
      {/* ── Left: Calendar ── */}
      <div className="w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col p-4 flex-shrink-0">
        <h2 className="text-sm font-bold text-gray-800 dark:text-white mb-3">Manage Appointments</h2>

        {/* Date range */}
        <div className="flex gap-2 mb-3">
          <div className="flex-1">
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">From</label>
            <input type="date" value={fromDate} onChange={e => { setFromDate(e.target.value); setSelected(new Date(e.target.value+'T00:00:00')); }}
              className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1.5 text-xs bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400" />
          </div>
          <div className="flex-1">
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">To</label>
            <input type="date" value={toDate} onChange={e => setToDate(e.target.value)}
              className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1.5 text-xs bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400" />
          </div>
        </div>

        {/* Calendar header */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-gray-800 dark:text-white">{MONTHS[calMonth]} {calYear}</span>
          <div className="flex gap-1">
            <button onClick={prevMonth} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"><ChevronLeft className="w-3.5 h-3.5 text-gray-500" /></button>
            <button onClick={nextMonth} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"><ChevronRight className="w-3.5 h-3.5 text-gray-500" /></button>
          </div>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 mb-1">
          {DAYS.map(d => <div key={d} className="text-center text-xs text-gray-400 font-medium py-0.5">{d}</div>)}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-0.5">
          {Array.from({length:firstDay}).map((_,i) => <div key={'e'+i} />)}
          {Array.from({length:daysInMonth}).map((_,i) => {
            const day = i + 1;
            const isToday   = day===today.getDate() && calMonth===today.getMonth() && calYear===today.getFullYear();
            const isSelected= day===selected.getDate() && calMonth===selected.getMonth() && calYear===selected.getFullYear();
            const isWeekend = new Date(calYear,calMonth,day).getDay()===0 || new Date(calYear,calMonth,day).getDay()===6;
            return (
              <button key={day} onClick={() => selectDay(day)}
                className={`text-xs py-1.5 rounded text-center transition-all font-medium ${
                  isSelected  ? 'bg-teal-600 text-white'
                  : isToday   ? 'border border-teal-500 text-teal-600'
                  : isWeekend ? 'text-teal-500 hover:bg-gray-50'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}>
                {day}
              </button>
            );
          })}
        </div>

        {/* Selected date display */}
        <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
          <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">{formatSelectedDate(selected)}</p>
        </div>

        {/* Buttons */}
        <div className="flex gap-2 mt-3">
          <button onClick={fetchApts}
            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold py-2 rounded-lg flex items-center justify-center gap-1 transition-colors">
            <RefreshCw className="w-3 h-3" /> Refresh
          </button>
          <button onClick={() => setShowSchedule(true)}
            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold py-2 rounded-lg transition-colors">
            Schedule
          </button>
        </div>
      </div>

      {/* ── Right: Appointment list ── */}
      <div className="flex-1 flex flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
        {/* Search & filter bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search Doctor, Patient"
              className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-xs bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400" />
          </div>
          <div className="relative">
            <button onClick={()=>setShowFilterMenu(v=>!v)} className="flex items-center gap-1.5 border border-gray-200 dark:border-gray-600 px-3 py-2 rounded-lg text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700">
              <Filter className="w-3.5 h-3.5" /> {statusFilter==='all' ? 'Filter' : statusFilter}
            </button>
            {showFilterMenu && (
              <div className="absolute right-0 mt-1 w-40 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg shadow-xl z-20 overflow-hidden">
                {['all','pending','approved','completed','cancelled'].map(s => (
                  <button key={s} onClick={()=>{setStatusFilter(s); setShowFilterMenu(false);}}
                    className={`w-full text-left px-3 py-2 text-xs capitalize hover:bg-gray-50 dark:hover:bg-gray-700 ${statusFilter===s?'text-teal-600 font-semibold bg-teal-50 dark:bg-teal-900/20':'text-gray-600 dark:text-gray-300'}`}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
              <Calendar className="w-12 h-12 text-teal-300 mb-3" />
              <h3 className="text-sm font-bold text-gray-700 dark:text-white mb-1">No Appointments Scheduled</h3>
              <p className="text-xs text-gray-400 mb-4">There are no appointments scheduled for today. You can schedule a new one.</p>
              <button onClick={() => setShowSchedule(true)}
                className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors">
                <Calendar className="w-3.5 h-3.5" /> Schedule New Appointment
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((a, i) => (
                <div key={a._id||i} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-600 font-bold text-sm">
                        {(a.patientName||a.patient?.name||'P')[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-800 dark:text-white">{a.patientName||a.patient?.name||'—'}</p>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="text-xs text-gray-400 flex items-center gap-1"><Calendar className="w-3 h-3" />{a.date?new Date(a.date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'—'}</span>
                          <span className="text-xs text-gray-400 flex items-center gap-1"><Clock className="w-3 h-3" />{a.preferredTime||'—'}</span>
                          <span className="text-xs text-gray-400 flex items-center gap-1"><Stethoscope className="w-3 h-3" />{a.department||'—'}</span>
                        </div>
                        {a.referenceNumber && <p className="text-xs text-teal-600 font-mono mt-1">Ref: {a.referenceNumber}</p>}
                      </div>
                    </div>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border capitalize ${STATUS_COLOR[a.status]||'bg-gray-100 text-gray-500 border-gray-200'}`}>
                      {a.status||'pending'}
                    </span>
                  </div>
                  {a.reason && <p className="text-xs text-gray-500 mt-2 ml-12">{a.reason}</p>}
                  <div className="flex items-center gap-2 mt-3 ml-12">
                    {['approved','completed','cancelled'].map(s => (
                      <button key={s} onClick={async () => {
                        try { await api.put(`/appointments/${a._id}/status`, { status:s }); toast.success(`Status: ${s}`); fetchApts(); }
                        catch (err) { toast.error(err.response?.data?.message || 'Could not update status'); }
                      }} className={`text-xs font-semibold px-3 py-1 rounded-lg border transition-colors capitalize ${
                        s==='approved'  ? 'border-blue-200 text-blue-600 hover:bg-blue-50'
                        :s==='completed'? 'border-green-200 text-green-600 hover:bg-green-50'
                        :'border-red-200 text-red-500 hover:bg-red-50'
                      }`}>{s}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Schedule Modal ── */}
      {showSchedule && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6">
            <h3 className="text-base font-bold text-gray-800 dark:text-white mb-4">Schedule New Appointment</h3>
            <form onSubmit={handleSchedule} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Patient Name *</label>
                  <input value={schedForm.patientName} onChange={e=>setSchedForm(f=>({...f,patientName:e.target.value}))} placeholder="Full name"
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Phone *</label>
                  <input value={schedForm.phone} onChange={e=>setSchedForm(f=>({...f,phone:e.target.value}))} placeholder="+91 XXXXX"
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Department *</label>
                <select value={schedForm.department} onChange={e=>setSchedForm(f=>({...f,department:e.target.value}))}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer">
                  <option value="">Select department</option>
                  {DEPTS.map(d=><option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Date</label>
                  <input type="date" value={schedForm.date} onChange={e=>setSchedForm(f=>({...f,date:e.target.value}))}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Preferred Time</label>
                  <select value={schedForm.preferredTime} onChange={e=>setSchedForm(f=>({...f,preferredTime:e.target.value}))}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer">
                    {['morning','afternoon','evening'].map(t=><option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Reason</label>
                <textarea rows={2} value={schedForm.reason} onChange={e=>setSchedForm(f=>({...f,reason:e.target.value}))} placeholder="Reason for visit..."
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={saving}
                  className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-60">
                  {saving ? 'Scheduling...' : 'Schedule'}
                </button>
                <button type="button" onClick={()=>setShowSchedule(false)}
                  className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold py-2.5 rounded-xl text-sm hover:bg-gray-50 dark:hover:bg-gray-700">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
