// client/src/pages/doctor/DoctorPatientDetails.jsx
// BULLETPROOF VERSION — works with or without full API
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Edit2, Activity, FileText, AlertCircle,
  Pill, ChevronRight, ChevronLeft, Save, X,
  Search, Loader2, RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

// Use axios directly to avoid any api.js baseURL issues
import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function authHeaders() {
  // Try multiple common token storage keys
  const token =
    localStorage.getItem('krushnam_token')   ||
    localStorage.getItem('token')        ||
    localStorage.getItem('authToken')    ||
    sessionStorage.getItem('token')      ||
    '';
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiGet(path, params = {}) {
  const res = await axios.get(`${BASE}${path}`, {
    headers: authHeaders(),
    params,
  });
  return res.data;
}

async function apiPost(path, body = {}) {
  const res = await axios.post(`${BASE}${path}`, body, {
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
  });
  return res.data;
}


const VITAL_META = {
  bp:     { label:'BP',     unit:'mmHg', emoji:'🩸' },
  pulse:  { label:'Pulse',  unit:'bpm',  emoji:'💓' },
  temp:   { label:'Temp',   unit:'°F',   emoji:'🌡️' },
  spo2:   { label:'SpO2',   unit:'%',    emoji:'💨' },
  weight: { label:'Weight', unit:'kg',   emoji:'⚖️' },
  height: { label:'Height', unit:'cm',   emoji:'📏' },
  rr:     { label:'RR',     unit:'/min', emoji:'🌬️' },
};

export default function PatientDetails({ currentPatient, setCurrentPatient }) {
  const [patient,       setPatient]       = useState(null);
  const [pageLoading,   setPageLoading]   = useState(true);
  const [saving,        setSaving]        = useState(false);
  const [sidebarOpen,   setSidebarOpen]   = useState(true);
  const [recentList,    setRecentList]    = useState([]);
  const [showVitalForm, setShowVitalForm] = useState(false);
  const [showSearch,    setShowSearch]    = useState(false);
  const [searchQ,       setSearchQ]       = useState('');
  const [searchRes,     setSearchRes]     = useState([]);
  const [searching,     setSearching]     = useState(false);
  const [isDemoMode,    setIsDemoMode]    = useState(false);
  const [history,       setHistory]       = useState({ appointments:[], invoices:[], prescriptions:[] });

  const [form, setForm] = useState({
    chiefComplaint:'', physicalExamination:'',
    pastMedicalHistory:'', drugAllergies:'',
    generalAllergies:'', currentMedications:'',
  });
  const [vitals,    setVitals]    = useState([]);
  const [vitalForm, setVitalForm] = useState({ bp:'', pulse:'', temp:'', spo2:'', weight:'', height:'', rr:'' });

  // ── Load on mount ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (currentPatient?._id) {
      loadPatient(currentPatient._id);
    } else {
      loadFirstPatient();
    }
    loadRecent();
  }, []); // eslint-disable-line

  useEffect(() => {
    if (currentPatient?._id && currentPatient._id !== patient?._id) {
      loadPatient(currentPatient._id);
    }
  }, [currentPatient]); // eslint-disable-line

  // ── Load first patient ────────────────────────────────────────────────────
  const loadFirstPatient = async () => {
    setPageLoading(true);
    try {
      const data = await apiGet('/doctors/patients', { page:1, limit:1 });
      if (data.success && data.users?.length > 0) {
        const first = data.users[0];
        setCurrentPatient?.(first);
        await loadPatient(first._id);
        setIsDemoMode(false);
      } else {
        // No patients in DB — show demo
        clearPatient();
      }
    } catch (err) {
      console.error('loadFirstPatient failed:', err.message);
      clearPatient();
    }
    setPageLoading(false);
  };

  const clearPatient = () => {
    setIsDemoMode(false);
    setPatient(null);
    setHistory({ appointments:[], invoices:[], prescriptions:[] });
    setForm({
      chiefComplaint:'', physicalExamination:'', pastMedicalHistory:'',
      drugAllergies:'', generalAllergies:'', currentMedications:'',
    });
    setVitals([]);
  };

  // ── Load a patient ────────────────────────────────────────────────────────
  const loadPatient = async (patientId) => {
    if (!patientId || patientId === 'demo-patient-001') return;
    setPageLoading(true);
    try {
      const data = await apiGet(`/doctors/patients/${patientId}`);
      if (data.success) {
        setPatient(data.patient);
        setIsDemoMode(false);
        setHistory({
          appointments: data.appointments || [],
          invoices:     data.invoices     || [],
          prescriptions:data.prescriptions|| [],
        });
        if (data.emr) {
          setForm({
            chiefComplaint:      data.emr.chiefComplaint      || '',
            physicalExamination: data.emr.physicalExamination || '',
            pastMedicalHistory:  data.emr.pastMedicalHistory  || '',
            drugAllergies:       data.emr.drugAllergies        || data.patient?.drugAllergies       || '',
            generalAllergies:    data.emr.generalAllergies     || data.patient?.generalAllergies    || '',
            currentMedications:  data.emr.currentMedications   || data.patient?.currentMedications  || '',
          });
          setVitals(data.emr.vitals || []);
        } else {
          setForm({
            chiefComplaint: '', physicalExamination: '',
            pastMedicalHistory:  '',
            drugAllergies:       data.patient?.drugAllergies      || '',
            generalAllergies:    data.patient?.generalAllergies   || '',
            currentMedications:  data.patient?.currentMedications || '',
          });
          setVitals([]);
        }
      } else {
        toast.error(data.message || 'Failed to load patient');
      }
    } catch (err) {
      console.error('loadPatient error:', err.message);
      toast.error('Failed to load patient. Check server is running.');
    }
    setPageLoading(false);
  };

  // ── Load recent patient list ──────────────────────────────────────────────
  const loadRecent = async () => {
    try {
      const data = await apiGet('/doctors/patients', { page:1, limit:8 });
      if (data.success) setRecentList(data.users || []);
    } catch {}
  };

  // ── Search patients ───────────────────────────────────────────────────────
  const handleSearch = async () => {
    if (!searchQ.trim()) return;
    setSearching(true);
    try {
      const data = await apiGet('/doctors/patients', { search: searchQ.trim(), page:1, limit:10 });
      setSearchRes(data.users || []);
    } catch { setSearchRes([]); }
    setSearching(false);
  };

  const pickFromSearch = (p) => {
    setShowSearch(false);
    setSearchQ('');
    setSearchRes([]);
    setCurrentPatient?.(p);
    loadPatient(p._id);
  };

  // ── Save EMR ──────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!form.chiefComplaint.trim()) {
      toast.error('Chief Complaint is required');
      return;
    }
    if (!patient?._id) { toast.error('No patient selected'); return; }
    setSaving(true);
    try {
      await apiPost('/doctors/emr', { patientId: patient._id, ...form, vitals });
      toast.success('Patient information saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed. Check server.');
    }
    setSaving(false);
  };

  // ── Add vital ─────────────────────────────────────────────────────────────
  const addVital = () => {
    const hasValue = Object.values(vitalForm).some(v => v.trim());
    if (!hasValue) { toast.error('Enter at least one vital value'); return; }
    setVitals(v => [...v, { ...vitalForm, recordedAt: new Date().toISOString() }]);
    setVitalForm({ bp:'', pulse:'', temp:'', spo2:'', weight:'', height:'', rr:'' });
    setShowVitalForm(false);
    toast.success('Vital saved');
  };

  const handleClear = () => {
    setForm({ chiefComplaint:'', physicalExamination:'', pastMedicalHistory:'', drugAllergies:'', generalAllergies:'', currentMedications:'' });
    setVitals([]);
    toast('Form cleared');
  };

  const calcAge = (dob) => {
    if (!dob) return 'N/A';
    return `${Math.floor((Date.now() - new Date(dob)) / (365.25*24*3600*1000))} years`;
  };

  const now     = new Date();
  const dateStr = now.toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' });
  const timeStr = now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', hour12:true });
  const lastVital = vitals.length > 0 ? vitals[vitals.length - 1] : null;

  return (
    <div className="flex h-[calc(100vh-3.5rem)] bg-gray-50">

      {/* ══════════════════════ MAIN ══════════════════════ */}
      <div className="flex-1 overflow-y-auto flex flex-col min-w-0">

        {/* ── Patient header bar ── */}
        <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            {patient ? (
              <>
                <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-sm flex-shrink-0">
                  {patient.name?.[0]?.toUpperCase() || 'P'}
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                    {patient.name}
                  </p>
                  <p className="text-xs text-gray-400">
                    Mobile: <span className="text-gray-600">{patient.phone || 'N/A'}</span>
                    &nbsp;·&nbsp;
                    Email: <span className="text-teal-600">{patient.email || 'N/A'}</span>
                  </p>
                </div>
              </>
            ) : pageLoading ? (
              <span className="text-xs text-gray-400 flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-500" /> Loading patient...
              </span>
            ) : (
              <span className="text-xs text-gray-400">No patient loaded</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative">
              <button onClick={() => setShowSearch(s => !s)}
                className="flex items-center gap-1.5 text-xs border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 text-gray-600 transition-colors">
                <Search className="w-3 h-3" /> Change Patient
              </button>
              <AnimatePresence>
                {showSearch && (
                  <motion.div
                    initial={{opacity:0,y:6,scale:0.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:6,scale:0.97}}
                    className="absolute right-0 top-full mt-1 w-72 bg-white border border-gray-200 rounded-xl shadow-2xl z-50 overflow-hidden"
                  >
                    <div className="p-3 border-b border-gray-100">
                      <div className="flex gap-2">
                        <input value={searchQ} onChange={e => setSearchQ(e.target.value)}
                          onKeyDown={e => e.key==='Enter' && handleSearch()}
                          placeholder="Search name / phone..." autoFocus
                          className="flex-1 text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-teal-400" />
                        <button onClick={handleSearch} disabled={searching}
                          className="bg-teal-600 text-white text-xs px-2.5 py-1.5 rounded-lg font-semibold hover:bg-teal-700 disabled:opacity-60">
                          {searching ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Go'}
                        </button>
                      </div>
                    </div>
                    <div className="max-h-56 overflow-y-auto">
                      {(searchRes.length > 0 ? searchRes : recentList).map(p => (
                        <button key={p._id} onClick={() => pickFromSearch(p)}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-teal-50 text-left border-b border-gray-50 last:border-0 transition-colors">
                          <div className="w-7 h-7 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 text-xs font-bold flex-shrink-0">
                            {p.name?.[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-gray-800 truncate">{p.name}</p>
                            <p className="text-xs text-gray-400 truncate">{p.phone || p.email}</p>
                          </div>
                        </button>
                      ))}
                      {searchRes.length === 0 && searchQ && !searching && (
                        <p className="text-xs text-gray-400 text-center py-4">No results</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="text-right">
              <p className="text-xs font-bold text-gray-700">{dateStr}</p>
              <p className="text-xs text-gray-400">{timeStr}</p>
            </div>
          </div>
        </div>

        {/* ── Content ── */}
        {pageLoading && !patient ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-teal-500" />
            <p className="text-sm text-gray-400">Loading patient data...</p>
          </div>
        ) : (
          <div className="p-3 space-y-3">

            {/* Basic Info + Vitals */}
            <div className="grid grid-cols-2 gap-3">

              {/* Basic Info */}
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
                  <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-teal-600" /> Basic Info
                  </span>
                  <Edit2 className="w-3 h-3 text-teal-400" />
                </div>
                <div className="px-3 py-2.5 space-y-2">
                  {[
                    { label:'Gender',      value: patient?.gender      ? (patient.gender.charAt(0).toUpperCase()+patient.gender.slice(1)) : 'N/A' },
                    { label:'Blood Group', value: patient?.bloodGroup  || 'N/A' },
                    { label:'DOB',         value: patient?.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString('en-IN') : 'N/A' },
                    { label:'Age',         value: patient?.dateOfBirth ? calcAge(patient.dateOfBirth) : 'N/A years' },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-center justify-between text-xs">
                      <span className="text-gray-400">{label}:</span>
                      <span className={`font-semibold ${value==='N/A'||value==='N/A years'?'text-gray-300':'text-gray-700'}`}>{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Vital Signs */}
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
                  <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-teal-600" /> Vital Signs
                  </span>
                  {vitals.length > 0 && (
                    <span className="text-xs bg-teal-100 text-teal-700 font-bold px-1.5 py-0.5 rounded-full">{vitals.length}</span>
                  )}
                </div>
                <div className="px-3 py-2.5">
                  {showVitalForm ? (
                    <div>
                      <div className="grid grid-cols-2 gap-2 mb-2">
                        {Object.entries(VITAL_META).map(([key, {label, unit}]) => (
                          <div key={key}>
                            <label className="block text-xs text-gray-400 mb-0.5">{label} ({unit})</label>
                            <input value={vitalForm[key]}
                              onChange={e => setVitalForm(v => ({...v,[key]:e.target.value}))}
                              className="w-full border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
                            />
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button onClick={addVital} className="flex-1 bg-teal-600 text-white text-xs font-semibold py-1.5 rounded-lg hover:bg-teal-700">Save</button>
                        <button onClick={() => setShowVitalForm(false)} className="flex-1 border border-gray-200 text-xs text-gray-600 py-1.5 rounded-lg hover:bg-gray-50">Cancel</button>
                      </div>
                    </div>
                  ) : lastVital ? (
                    <div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2">
                        {Object.entries(VITAL_META).map(([key, {label, emoji, unit}]) =>
                          lastVital[key] ? (
                            <div key={key} className="text-center bg-teal-50 border border-teal-100 rounded-lg p-1.5">
                              <p className="text-base leading-none">{emoji}</p>
                              <p className="text-xs font-bold text-teal-700">{lastVital[key]}</p>
                              <p className="text-xs text-gray-400">{label}</p>
                            </div>
                          ) : null
                        )}
                      </div>
                      <button onClick={() => setShowVitalForm(true)}
                        className="w-full text-xs text-teal-600 border border-teal-200 rounded-lg py-1 hover:bg-teal-50 transition-colors">
                        + Add New Vital
                      </button>
                    </div>
                  ) : (
                    <div className="text-center py-3">
                      <p className="text-xs text-gray-400 mb-2">No vitals recorded</p>
                      <button onClick={() => setShowVitalForm(true)}
                        className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-4 py-1.5 rounded-lg transition-colors">
                        Add Vitals
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Chief Complaint + Medical Background */}
            <div className="grid grid-cols-2 gap-3">
              {/* Chief Complaint */}
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-teal-600 text-white">
                  <span className="text-xs font-bold flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /> Chief Complaint</span>
                  <span className="text-xs text-teal-200">*Required</span>
                </div>
                <div className="p-2">
                  <textarea rows={5} value={form.chiefComplaint}
                    onChange={e => setForm(f => ({...f,chiefComplaint:e.target.value}))}
                    placeholder="Enter the main reason for patient's visit..."
                    className="w-full text-xs text-gray-700 placeholder-gray-300 resize-none focus:outline-none leading-relaxed"
                  />
                </div>
              </div>

              {/* Medical Background */}
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="flex items-center gap-1.5 px-3 py-2 bg-teal-600 text-white">
                  <FileText className="w-3.5 h-3.5" />
                  <span className="text-xs font-bold">Medical Background</span>
                </div>
                <div className="p-2.5 space-y-2">
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-1">Past Medical History</p>
                    <textarea rows={2} value={form.pastMedicalHistory}
                      onChange={e => setForm(f => ({...f,pastMedicalHistory:e.target.value}))}
                      placeholder="Previous conditions, surgeries, hospitalizations..."
                      className="w-full text-xs placeholder-gray-300 border border-gray-100 rounded-lg p-1.5 resize-none focus:outline-none focus:ring-1 focus:ring-teal-300"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="border border-orange-100 bg-orange-50 rounded-lg p-1.5">
                      <div className="flex items-center gap-1 text-xs font-semibold text-orange-600 mb-1">
                        <AlertCircle className="w-3 h-3" /> Drug Allergies
                      </div>
                      <input value={form.drugAllergies}
                        onChange={e => setForm(f => ({...f,drugAllergies:e.target.value}))}
                        placeholder="e.g., Penicillin"
                        className="w-full text-xs bg-transparent placeholder-orange-300 focus:outline-none text-gray-700"
                      />
                    </div>
                    <div className="border border-orange-100 bg-orange-50 rounded-lg p-1.5">
                      <div className="flex items-center gap-1 text-xs font-semibold text-orange-600 mb-1">
                        <AlertCircle className="w-3 h-3" /> General Allergies
                      </div>
                      <input value={form.generalAllergies}
                        onChange={e => setForm(f => ({...f,generalAllergies:e.target.value}))}
                        placeholder="e.g., Peanuts"
                        className="w-full text-xs bg-transparent placeholder-orange-300 focus:outline-none text-gray-700"
                      />
                    </div>
                  </div>
                  <div className="border border-gray-100 rounded-lg p-1.5">
                    <div className="flex items-center gap-1 text-xs font-semibold text-gray-600 mb-1">
                      <Pill className="w-3 h-3 text-teal-500" /> Current Medications
                    </div>
                    <textarea rows={2} value={form.currentMedications}
                      onChange={e => setForm(f => ({...f,currentMedications:e.target.value}))}
                      placeholder="e.g., Lisinopril 10mg - Once daily"
                      className="w-full text-xs placeholder-gray-300 resize-none focus:outline-none text-gray-700"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Physical Examination */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="flex items-center gap-1.5 px-3 py-2 bg-teal-600 text-white">
                <Activity className="w-3.5 h-3.5" />
                <span className="text-xs font-bold">Physical Examination</span>
              </div>
              <div className="p-2">
                <textarea rows={3} value={form.physicalExamination}
                  onChange={e => setForm(f => ({...f,physicalExamination:e.target.value}))}
                  placeholder="General appearance, system-wise examination findings..."
                  className="w-full text-xs text-gray-700 placeholder-gray-300 resize-none focus:outline-none leading-relaxed"
                />
              </div>
            </div>

            {/* Appointment / Billing / Prescription History */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-gray-700 text-white">
                  <span className="text-xs font-bold">Recent Appointments</span>
                  <span className="text-xs text-gray-300">{history.appointments.length}</span>
                </div>
                <div className="p-2 space-y-1.5 max-h-40 overflow-y-auto">
                  {history.appointments.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-3">No appointment history</p>
                  ) : history.appointments.map((a,i) => (
                    <div key={a._id||i} className="text-xs border border-gray-100 rounded-lg p-1.5">
                      <div className="flex justify-between">
                        <span className="font-semibold text-gray-700">{a.date ? new Date(a.date).toLocaleDateString('en-IN',{day:'numeric',month:'short'}) : '—'}</span>
                        <span className={`px-1.5 rounded-full text-[10px] font-bold ${
                          a.status==='completed'?'bg-green-100 text-green-600':
                          a.status==='cancelled'?'bg-red-100 text-red-600':'bg-yellow-100 text-yellow-600'
                        }`}>{a.status||'pending'}</span>
                      </div>
                      <p className="text-gray-400 truncate">{a.reason || a.department || '—'}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-gray-700 text-white">
                  <span className="text-xs font-bold">Billing History</span>
                  <span className="text-xs text-gray-300">{history.invoices.length}</span>
                </div>
                <div className="p-2 space-y-1.5 max-h-40 overflow-y-auto">
                  {history.invoices.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-3">No invoices yet</p>
                  ) : history.invoices.map((inv,i) => (
                    <div key={inv._id||i} className="text-xs border border-gray-100 rounded-lg p-1.5 flex justify-between">
                      <span className="font-mono text-teal-600 font-semibold">#{inv.invoiceNumber}</span>
                      <span className="text-gray-600">₹{(inv.totalAmount||0).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-gray-700 text-white">
                  <span className="text-xs font-bold">Past Prescriptions</span>
                  <span className="text-xs text-gray-300">{history.prescriptions.length}</span>
                </div>
                <div className="p-2 space-y-1.5 max-h-40 overflow-y-auto">
                  {history.prescriptions.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-3">No prescriptions yet</p>
                  ) : history.prescriptions.map((rx,i) => (
                    <div key={rx._id||i} className="text-xs border border-gray-100 rounded-lg p-1.5">
                      <p className="font-semibold text-gray-700">{rx.createdAt ? new Date(rx.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short'}) : '—'}</p>
                      <p className="text-gray-400 truncate">{(rx.medicines||[]).map(m=>m.name).filter(Boolean).join(', ') || rx.diagnosis || '—'}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex justify-end gap-2 pb-2">
              <button onClick={handleClear}
                className="flex items-center gap-1.5 text-xs border border-gray-300 text-gray-600 hover:bg-gray-50 px-4 py-2 rounded-lg transition-colors">
                <X className="w-3.5 h-3.5 text-red-400" /> Clear Form
              </button>
              <button onClick={handleSave} disabled={saving}
                className="flex items-center gap-1.5 text-xs bg-teal-600 hover:bg-teal-700 text-white font-semibold px-5 py-2 rounded-lg transition-colors disabled:opacity-60">
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {saving ? 'Saving...' : 'Save Patient Information'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════ SIDEBAR ══════════════════════ */}
      <div className={`border-l border-gray-200 bg-white transition-all duration-200 flex-shrink-0 flex flex-col ${sidebarOpen ? 'w-52' : 'w-8'}`}>
        <button onClick={() => setSidebarOpen(s => !s)}
          className="flex items-center justify-center h-8 border-b border-gray-100 hover:bg-gray-50 transition-colors">
          {sidebarOpen ? <ChevronRight className="w-4 h-4 text-gray-400" /> : <ChevronLeft className="w-4 h-4 text-gray-400" />}
        </button>

        {sidebarOpen && (
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {!patient ? (
              <div className="text-center py-8">
                <FileText className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                <p className="text-xs text-gray-400 font-semibold">No Patient Selected</p>
                <p className="text-xs text-gray-300 mt-1">Select a patient to view their medical history</p>
              </div>
            ) : (
              <>
                {/* Patient mini card */}
                <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                  <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-xs flex-shrink-0">
                    {patient.name?.[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-800 truncate">{patient.name}</p>
                    <p className="text-xs text-gray-400 truncate">{patient.email}</p>
                  </div>
                </div>

                {(form.drugAllergies || form.generalAllergies) && (
                  <div className="bg-orange-50 border border-orange-100 rounded-lg p-2">
                    <p className="text-xs font-semibold text-orange-600 mb-1">⚠️ Allergies</p>
                    {form.drugAllergies    && <p className="text-xs text-gray-600 truncate">Drug: {form.drugAllergies}</p>}
                    {form.generalAllergies && <p className="text-xs text-gray-600 truncate">General: {form.generalAllergies}</p>}
                  </div>
                )}

                {form.currentMedications && (
                  <div className="bg-blue-50 border border-blue-100 rounded-lg p-2">
                    <p className="text-xs font-semibold text-blue-600 mb-1">💊 Medications</p>
                    <p className="text-xs text-gray-600">{form.currentMedications}</p>
                  </div>
                )}

                {lastVital && (
                  <div className="bg-teal-50 border border-teal-100 rounded-lg p-2">
                    <p className="text-xs font-semibold text-teal-600 mb-1">📊 Last Vitals</p>
                    {Object.entries(VITAL_META).map(([k, {label, unit}]) =>
                      lastVital[k] ? (
                        <p key={k} className="text-xs text-gray-600">
                          <span className="font-medium">{label}:</span> {lastVital[k]} {unit}
                        </p>
                      ) : null
                    )}
                  </div>
                )}

                {recentList.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1.5">Recent Patients</p>
                    <div className="space-y-1">
                      {recentList.slice(0,6).map(p => (
                        <button key={p._id}
                          onClick={() => { setCurrentPatient?.(p); loadPatient(p._id); }}
                          className={`w-full text-left px-2 py-1.5 rounded-lg text-xs transition-colors ${
                            patient?._id === p._id
                              ? 'bg-teal-100 text-teal-700 font-semibold'
                              : 'hover:bg-gray-50 text-gray-600'
                          }`}>
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
