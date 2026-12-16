// client/src/pages/receptionist/tabs/RecepCheckIn.jsx
import { useState, useEffect } from 'react';
import { Search, Users, Loader2, CheckCircle, Play } from 'lucide-react';
import api from '../../../utils/api';
import toast from 'react-hot-toast';

const STATUS_TABS = ['All','In Queue','In Progress','Completed'];
const QUEUE_STATUS = {
  pending:{'label':'Pending','color':'bg-yellow-100 text-yellow-700'},
  approved:{'label':'In Queue','color':'bg-blue-100 text-blue-700'},
  'in-progress':{'label':'In Progress','color':'bg-orange-100 text-orange-600'},
  completed:{'label':'Completed','color':'bg-green-100 text-green-700'},
  cancelled:{'label':'Cancelled','color':'bg-red-100 text-red-600'},
};

export default function RecepCheckIn() {
  const [apts,    setApts]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState('All');
  const [search,  setSearch]  = useState('');
  const [date,    setDate]    = useState(new Date().toISOString().split('T')[0]);
  const [doctors, setDoctors] = useState([]);
  const [doctor,  setDoctor]  = useState('all');
  const [updating,setUpdating]= useState(null);

  useEffect(() => { fetchApts(); fetchDoctors(); }, [date]); // eslint-disable-line

  const fetchDoctors = async () => {
    try { const {data} = await api.get('/doctors'); setDoctors(data.doctors||[]); } catch {}
  };

  const fetchApts = async () => {
    setLoading(true);
    try {
      const {data} = await api.get('/appointments?limit=100');
      const today = (data.appointments||[]).filter(a => {
        const d = a.date ? new Date(a.date) : new Date(a.createdAt);
        return d.toISOString().split('T')[0] === date;
      });
      setApts(today);
    } catch {}
    setLoading(false);
  };

  const updateStatus = async (id, status) => {
    setUpdating(id);
    try {
      await api.put(`/appointments/${id}`, { status });
      setApts(a => a.map(x => x._id === id ? {...x, status} : x));
      toast.success(`Updated to ${status}`);
    } catch { toast.error('Update failed'); }
    setUpdating(null);
  };

  const filtered = apts.filter(a => {
    const matchTab = tab==='All' ||
      (tab==='In Queue' && a.status==='approved') ||
      (tab==='In Progress' && a.status==='in-progress') ||
      (tab==='Completed' && a.status==='completed');
    const matchSearch = !search || (a.patientName||a.patient?.name||'').toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-5 py-4">
        <h1 className="text-lg font-bold text-gray-800 dark:text-white mb-3">Patient Check-In & Queue Management</h1>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            {STATUS_TABS.map(t=>(
              <button key={t} onClick={()=>setTab(t)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${tab===t?'bg-teal-600 text-white':'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>{t}</button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"/>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search Doctor, Patient"
                className="pl-9 pr-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-xs bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400 w-52"/>
            </div>
            <input type="date" value={date} onChange={e=>setDate(e.target.value)}
              className="border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-xs bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400"/>
            <select value={doctor} onChange={e=>setDoctor(e.target.value)}
              className="border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-xs bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400 cursor-pointer">
              <option value="all">All doctors</option>
              {doctors.map((d,i)=><option key={d._id||i} value={d._id}>{d.name||'Doctor'}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-5">
        {loading ? <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-teal-500"/></div>
        : filtered.length===0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-gray-200 dark:border-gray-700 rounded-2xl">
            <div className="w-16 h-16 rounded-full bg-teal-50 dark:bg-teal-900/20 flex items-center justify-center mb-3">
              <Users className="w-8 h-8 text-teal-400"/>
            </div>
            <h3 className="text-sm font-bold text-gray-700 dark:text-white mb-1">No appointments</h3>
            <p className="text-xs text-gray-400">There are no appointments scheduled for today</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((a,i)=>{
              const si = QUEUE_STATUS[a.status]||QUEUE_STATUS['pending'];
              return (
                <div key={a._id||i} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-600 font-bold text-sm">{(a.patientName||a.patient?.name||'P')[0].toUpperCase()}</div>
                    <div>
                      <p className="text-sm font-bold text-gray-800 dark:text-white">{a.patientName||a.patient?.name||'—'}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-gray-400">{a.phone||'—'}</span>
                        <span className="text-xs text-gray-400">{a.department||'—'}</span>
                        <span className="text-xs text-gray-400 capitalize">{a.preferredTime||'—'}</span>
                      </div>
                      {a.referenceNumber&&<p className="text-xs text-teal-600 font-mono mt-0.5">Ref: {a.referenceNumber}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${si.color}`}>{si.label}</span>
                    <div className="flex gap-1.5">
                      {a.status==='pending'&&<button onClick={()=>updateStatus(a._id,'approved')} disabled={updating===a._id} className="text-xs bg-blue-500 hover:bg-blue-600 text-white font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 disabled:opacity-60 transition-colors">{updating===a._id?<Loader2 className="w-3 h-3 animate-spin"/>:<Users className="w-3 h-3"/>}Check In</button>}
                      {a.status==='approved'&&<button onClick={()=>updateStatus(a._id,'in-progress')} disabled={updating===a._id} className="text-xs bg-orange-500 hover:bg-orange-600 text-white font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 disabled:opacity-60 transition-colors">{updating===a._id?<Loader2 className="w-3 h-3 animate-spin"/>:<Play className="w-3 h-3"/>}Start</button>}
                      {a.status==='in-progress'&&<button onClick={()=>updateStatus(a._id,'completed')} disabled={updating===a._id} className="text-xs bg-green-500 hover:bg-green-600 text-white font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 disabled:opacity-60 transition-colors">{updating===a._id?<Loader2 className="w-3 h-3 animate-spin"/>:<CheckCircle className="w-3 h-3"/>}Complete</button>}
                      {!['cancelled','completed'].includes(a.status)&&<button onClick={()=>updateStatus(a._id,'cancelled')} disabled={updating===a._id} className="text-xs border border-red-200 text-red-500 hover:bg-red-50 font-semibold px-3 py-1.5 rounded-lg disabled:opacity-60 transition-colors">Cancel</button>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
