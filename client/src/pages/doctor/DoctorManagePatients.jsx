// client/src/pages/doctor/DoctorManagePatients.jsx — FIXED COMPLETE
import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Search, RefreshCw, User, Phone, Mail, MapPin,
  Shield, Stethoscope, Calendar, FileText,
  Upload, Camera, Edit2, Save, X, Loader2,
  ChevronLeft, ChevronRight, AlertCircle, Pill,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import WebcamCaptureModal from '../../components/common/WebcamCaptureModal';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function getToken() {
  return (
    localStorage.getItem('krushnam_token') ||
    localStorage.getItem('token')      ||
    localStorage.getItem('authToken')  ||
    sessionStorage.getItem('token')    ||
    ''
  );
}

const http = axios.create({ baseURL: BASE });
http.interceptors.request.use(cfg => {
  const t = getToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

export default function DoctorManagePatients({ setCurrentPatient }) {
  const [patients,    setPatients]    = useState([]);
  const [selected,    setSelected]    = useState(null);
  const [detail,      setDetail]      = useState(null);  // { patient, emr, appointments }
  const [listLoading, setListLoading] = useState(true);
  const [detLoading,  setDetLoading]  = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [editMode,    setEditMode]    = useState(false);
  const [editForm,    setEditForm]    = useState({});
  const [page,        setPage]        = useState(1);
  const [totalPages,  setTotalPages]  = useState(1);
  const [total,       setTotal]       = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [search,      setSearch]      = useState('');
  const [photoBusy,   setPhotoBusy]   = useState(false);
  const [showWebcam,  setShowWebcam]  = useState(false);
  const fileInputRef = useRef(null);
  const LIMIT = 10;

  // ── fetch list ─────────────────────────────────────────────────────────────
  const fetchList = useCallback(async () => {
    setListLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (search.trim()) params.search = search.trim();
      const { data } = await http.get('/doctors/patients', { params });
      if (data.success) {
        setPatients(data.users || []);
        setTotal(data.total   || 0);
        setTotalPages(Math.ceil((data.total || 0) / LIMIT) || 1);
        if (!selected && data.users?.length) {
          selectPatient(data.users[0]);
        }
      } else {
        toast.error('Failed to load patients: ' + data.message);
      }
    } catch (err) {
      console.error('fetchList error:', err);
      const serverMsg = err.response?.data?.message;
      toast.error(serverMsg || `Cannot load patients (${err.response?.status || 'network error'}). Check that the server is running and reachable.`);
    }
    setListLoading(false);
  }, [page, search]); // eslint-disable-line

  useEffect(() => { fetchList(); }, [fetchList]);

  // ── select a patient ───────────────────────────────────────────────────────
  const selectPatient = async (p) => {
    setSelected(p);
    setCurrentPatient?.(p);
    setEditMode(false);
    setDetail(null);
    setDetLoading(true);
    try {
      const { data } = await http.get(`/doctors/patients/${p._id}`);
      if (data.success) {
        setDetail(data);
        setEditForm({
          name:       data.patient.name       || '',
          phone:      data.patient.phone      || '',
          gender:     data.patient.gender     || '',
          bloodGroup: data.patient.bloodGroup || '',
          street:     data.patient.address?.street  || '',
          city:       data.patient.address?.city    || '',
          state:      data.patient.address?.state   || '',
          zipCode:    data.patient.address?.zipCode || '',
          country:    data.patient.address?.country || 'India',
        });
      } else {
        toast.error(data.message || 'Could not load this patient\'s details');
        setDetail({ patient: p, emr: null, appointments: [] });
      }
    } catch (err) {
      console.error('selectPatient error:', err);
      toast.error(err.response?.data?.message || 'Could not load this patient\'s details');
      setDetail({ patient: p, emr: null, appointments: [] });
    }
    setDetLoading(false);
  };

  const handleSearch = () => { setSearch(searchInput); setPage(1); };
  const handleReset  = () => { setSearchInput(''); setSearch(''); setPage(1); };

  const handleSave = async () => {
    if (!selected?._id) return;
    setSaving(true);
    try {
      const { street, city, state, zipCode, country, ...basic } = editForm;
      await http.put(`/doctors/patients/${selected._id}`, {
        ...basic,
        address: { street, city, state, zipCode, country },
      });
      toast.success('Patient updated!');
      setEditMode(false);
      await selectPatient(selected); // reload the saved record from the server
      fetchList();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
    setSaving(false);
  };

  // ── Profile photo: file upload or webcam capture, both saved as base64 ──
  const savePhoto = async (base64) => {
    if (!selected?._id) return;
    setPhotoBusy(true);
    try {
      await http.put(`/doctors/patients/${selected._id}`, { profileImage: base64 });
      toast.success('Photo updated!');
      setDetail(d => d ? { ...d, patient: { ...d.patient, profileImage: base64 } } : d);
      fetchList();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save photo');
    }
    setPhotoBusy(false);
  };

  const handleFilePicked = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again later
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please choose an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return; }
    const reader = new FileReader();
    reader.onload = () => savePhoto(reader.result);
    reader.onerror = () => toast.error('Could not read that file');
    reader.readAsDataURL(file);
  };

  const patient      = detail?.patient      || selected;
  const emr          = detail?.emr;
  const appointments = detail?.appointments || [];

  const patientCode = patient?.patientId || (patient?._id
    ? `P${String(patient._id).slice(-6).toUpperCase()}`
    : '');

  const calcAge = (dob) => {
    if (!dob) return '—';
    const y = Math.floor((Date.now() - new Date(dob)) / (365.25 * 24 * 3600 * 1000));
    return `${y} years`;
  };

  const InfoRow = ({ label, value }) => (
    <div className="flex py-1.5 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-400 w-36 flex-shrink-0">{label}</span>
      <span className="text-xs font-semibold text-gray-700 flex-1 break-all">{value || '—'}</span>
    </div>
  );

  const Tag = ({ text, color = 'teal' }) => {
    const cls = {
      teal:   'bg-teal-100 text-teal-700',
      orange: 'bg-orange-100 text-orange-700',
      red:    'bg-red-100 text-red-600',
      blue:   'bg-blue-100 text-blue-700',
    };
    return <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${cls[color]}`}>{text}</span>;
  };

  const STATUS_PILL = {
    completed: 'bg-green-100 text-green-700',
    approved:  'bg-blue-100 text-blue-700',
    pending:   'bg-yellow-100 text-yellow-700',
    cancelled: 'bg-red-100 text-red-600',
  };

  return (
    <>
    <div className="flex h-[calc(100vh-3.5rem)] bg-gray-50">

      {/* ═══════════════ LEFT — Patient List ═══════════════ */}
      <div className="w-60 bg-white border-r border-gray-200 flex flex-col flex-shrink-0">

        {/* Header */}
        <div className="px-3 pt-3 pb-2 border-b border-gray-100">
          <div className="flex items-center gap-1.5 mb-2">
            <User className="w-3.5 h-3.5 text-teal-600" />
            <span className="text-xs font-bold text-gray-700">Patients</span>
            <span className="ml-auto bg-teal-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full leading-none">
              {total} total
            </span>
          </div>

          {/* Search */}
          <div className="flex gap-1">
            <input
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="Search name / phone..."
              className="flex-1 text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-teal-400 bg-gray-50 min-w-0"
            />
            <button onClick={handleSearch}
              className="bg-teal-600 text-white text-xs px-2.5 py-1.5 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
              Search
            </button>
            <button onClick={handleReset}
              className="border border-gray-200 text-xs px-1.5 py-1.5 rounded-lg hover:bg-gray-50 text-gray-400 transition-colors">
              <RefreshCw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {listLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2 px-3 py-3 animate-pulse">
                <div className="w-9 h-9 rounded-full bg-gray-200 flex-shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-2.5 bg-gray-200 rounded w-3/4" />
                  <div className="h-2 bg-gray-100 rounded w-1/2" />
                </div>
              </div>
            ))
          ) : patients.length === 0 ? (
            <div className="py-12 text-center px-3">
              <User className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-xs text-gray-400 font-medium">No patients found</p>
              {search && (
                <button onClick={handleReset}
                  className="text-xs text-teal-600 underline mt-1">
                  Clear search
                </button>
              )}
              <p className="text-xs text-gray-300 mt-2">
                Run: node seed-all.js<br />to add sample patients
              </p>
            </div>
          ) : patients.map(p => (
            <button key={p._id}
              onClick={() => selectPatient(p)}
              className={`w-full flex items-center gap-2.5 px-3 py-3 text-left hover:bg-gray-50 transition-colors ${
                selected?._id === p._id ? 'bg-teal-50 border-l-2 border-l-teal-500' : ''
              }`}
            >
              <div className="w-9 h-9 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 text-xs font-bold flex-shrink-0 overflow-hidden">
                {p.profileImage
                  ? <img src={p.profileImage} alt="" className="w-full h-full object-cover" />
                  : (p.name?.[0]?.toUpperCase() || 'P')
                }
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-gray-800 truncate">{p.name}</p>
                <p className="text-xs text-gray-400 truncate">{p.phone || 'No phone'}</p>
                {p.email && <p className="text-xs text-gray-300 truncate">{p.email}</p>}
              </div>
              <span className="text-xs text-teal-600 font-bold flex-shrink-0">
                P{String(p._id).slice(-6).toUpperCase()}
              </span>
            </button>
          ))}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-gray-100 bg-gray-50">
          <span className="text-xs text-gray-400">Page {page}/{totalPages}</span>
          <div className="flex gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="text-xs border border-gray-200 px-2 py-1 rounded hover:bg-gray-50 disabled:opacity-40 transition-colors">
              Prev
            </button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="text-xs border border-gray-200 px-2 py-1 rounded hover:bg-gray-50 disabled:opacity-40 transition-colors">
              Next
            </button>
          </div>
        </div>
      </div>

      {/* ═══════════════ RIGHT — Patient Detail ═══════════════ */}
      <div className="flex-1 overflow-y-auto">

        {!patient ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-200">
            <User className="w-16 h-16 mb-3" />
            <p className="text-sm text-gray-400 font-medium">Select a patient to view details</p>
          </div>
        ) : (
          <>
            {/* Header banner */}
            <div className="bg-teal-600 text-white px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-xl overflow-hidden flex-shrink-0">
                  {patient.profileImage
                    ? <img src={patient.profileImage} alt="" className="w-full h-full object-cover" />
                    : (patient.name?.[0]?.toUpperCase() || 'P')
                  }
                </div>
                <div>
                  <h2 className="text-base font-bold">{patient.name}</h2>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-mono">{patientCode}</span>
                    {patient.bloodGroup && <span className="text-xs text-teal-200">{patient.bloodGroup}</span>}
                    {patient.gender && (
                      <span className="text-xs text-teal-200 capitalize flex items-center gap-1">
                        <User className="w-3 h-3" /> {patient.gender}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <p className="text-xs text-teal-200 hidden md:block">
                  Created: {patient.createdAt
                    ? new Date(patient.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })
                    : '—'}
                </p>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFilePicked} />
                <button onClick={() => fileInputRef.current?.click()} disabled={photoBusy}
                  className="flex items-center gap-1 text-xs bg-white/20 hover:bg-white/30 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                  {photoBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />} Upload
                </button>
                <button onClick={() => setShowWebcam(true)} disabled={photoBusy}
                  className="flex items-center gap-1 text-xs bg-white/20 hover:bg-white/30 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                  <Camera className="w-3 h-3" /> Webcam
                </button>
                <button onClick={() => setEditMode(e => !e)}
                  className="flex items-center gap-1 text-xs bg-white text-teal-700 px-2.5 py-1.5 rounded-lg font-semibold hover:bg-teal-50 transition-colors">
                  <Edit2 className="w-3 h-3" /> {editMode ? 'Cancel' : 'Edit'}
                </button>
              </div>
            </div>

            {/* Loading skeleton */}
            {detLoading ? (
              <div className="p-4 space-y-4">
                {[1,2,3].map(i => (
                  <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse">
                    <div className="h-3 bg-gray-200 rounded w-1/4 mb-3" />
                    {[1,2,3].map(j => <div key={j} className="h-2.5 bg-gray-100 rounded mb-2" />)}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 space-y-4">

                {/* ── Edit form ── */}
                {editMode && (
                  <motion.div initial={{ opacity:0, y:-8 }} animate={{ opacity:1, y:0 }}
                    className="bg-white border border-teal-200 rounded-xl p-4">
                    <h3 className="text-sm font-bold text-gray-800 mb-3">Edit Patient Information</h3>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      {[
                        { label:'Full Name',   key:'name',       type:'text' },
                        { label:'Phone',       key:'phone',      type:'tel'  },
                        { label:'Gender',      key:'gender',     type:'select', opts:['male','female','other'] },
                        { label:'Blood Group', key:'bloodGroup', type:'select', opts:['A+','A-','B+','B-','AB+','AB-','O+','O-'] },
                        { label:'Street',      key:'street',     type:'text' },
                        { label:'City',        key:'city',       type:'text' },
                        { label:'State',       key:'state',      type:'text' },
                        { label:'Zip Code',    key:'zipCode',    type:'text' },
                        { label:'Country',     key:'country',    type:'text' },
                      ].map(({ label, key, type, opts }) => (
                        <div key={key}>
                          <label className="block text-xs font-semibold text-gray-500 mb-1">{label}</label>
                          {type === 'select' ? (
                            <select value={editForm[key] || ''} onChange={e => setEditForm(f => ({...f, [key]: e.target.value }))}
                              className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400 cursor-pointer">
                              <option value="">Select</option>
                              {opts.map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                          ) : (
                            <input type={type} value={editForm[key] || ''} onChange={e => setEditForm(f => ({...f, [key]: e.target.value }))}
                              className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400" />
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={handleSave} disabled={saving}
                        className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-4 py-2 rounded-lg disabled:opacity-60 transition-colors">
                        {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <Save className="w-3.5 h-3.5" /> Save Changes
                      </button>
                      <button onClick={() => setEditMode(false)}
                        className="flex items-center gap-1.5 border border-gray-200 text-gray-600 text-xs font-semibold px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors">
                        <X className="w-3.5 h-3.5" /> Cancel
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* Contact + Address */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white border border-gray-200 rounded-xl p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600 mb-3 pb-2 border-b border-gray-100">
                      <Phone className="w-3.5 h-3.5 text-teal-500" /> CONTACT INFORMATION
                    </div>
                    <InfoRow label="Mobile"  value={patient.phone} />
                    <InfoRow label="Email"   value={patient.email} />
                    <InfoRow label="DOB"     value={patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString('en-IN') : '—'} />
                    <InfoRow label="Age"     value={calcAge(patient.dateOfBirth)} />
                    <InfoRow label="Gender"  value={patient.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : '—'} />
                    <InfoRow label="Blood"   value={patient.bloodGroup} />
                  </div>
                  <div className="bg-white border border-gray-200 rounded-xl p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600 mb-3 pb-2 border-b border-gray-100">
                      <MapPin className="w-3.5 h-3.5 text-teal-500" /> ADDRESS
                    </div>
                    <InfoRow label="Street"   value={patient.address?.street} />
                    <InfoRow label="City"     value={patient.address?.city} />
                    <InfoRow label="State"    value={patient.address?.state} />
                    <InfoRow label="Zip Code" value={patient.address?.zipCode} />
                    <InfoRow label="Country"  value={patient.address?.country || 'India'} />
                  </div>
                </div>

                {/* Insurance */}
                <div className="bg-white border border-gray-200 rounded-xl p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600 mb-3 pb-2 border-b border-gray-100">
                    <Shield className="w-3.5 h-3.5 text-teal-500" /> INSURANCE DETAILS
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6">
                    <InfoRow label="Policy Number"   value={patient.insurance?.policyNumber} />
                    <InfoRow label="ABHA Number"     value={patient.insurance?.abhaNumber} />
                    <InfoRow label="Certificate No." value={patient.insurance?.certificateNo} />
                    <InfoRow label="Sum Insured"     value={patient.insurance?.sumInsured ? `₹${Number(patient.insurance.sumInsured).toLocaleString('en-IN')}` : '—'} />
                    <InfoRow label="Company/TPA ID"  value={patient.insurance?.companyId} />
                    <InfoRow label="Insurance Start" value={patient.insurance?.startDate ? new Date(patient.insurance.startDate).toLocaleDateString('en-IN') : '—'} />
                  </div>
                </div>

                {/* Medical Details */}
                <div className="bg-white border border-gray-200 rounded-xl p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600 mb-3 pb-2 border-b border-gray-100">
                    <Stethoscope className="w-3.5 h-3.5 text-teal-500" /> MEDICAL DETAILS
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 w-36">Drug Allergies</span>
                        {emr?.drugAllergies || patient.drugAllergies
                          ? <Tag text={(emr?.drugAllergies || patient.drugAllergies).slice(0,12)} color="red" />
                          : <span className="text-xs text-gray-300">None</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 w-36">Current Medications</span>
                        {emr?.currentMedications || patient.currentMedications
                          ? <Tag text={(emr?.currentMedications || patient.currentMedications).split(',')[0].slice(0,12)} color="teal" />
                          : <span className="text-xs text-gray-300">None</span>}
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="text-xs text-gray-400 w-36 flex-shrink-0">Past Medical History</span>
                        <span className="text-xs text-gray-600">{emr?.pastMedicalHistory || '—'}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 w-36">General Allergies</span>
                        {emr?.generalAllergies || patient.generalAllergies
                          ? <Tag text={(emr?.generalAllergies || patient.generalAllergies).slice(0,12)} color="orange" />
                          : <span className="text-xs text-gray-300">None</span>}
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="text-xs text-gray-400 w-36 flex-shrink-0">Chief Complaint</span>
                        <span className="text-xs text-gray-600 line-clamp-2">{emr?.chiefComplaint || '—'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* EMR Overview */}
                <div className="bg-white border border-gray-200 rounded-xl p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600 mb-3 pb-2 border-b border-gray-100">
                    <FileText className="w-3.5 h-3.5 text-teal-500" /> EMR OVERVIEW
                  </div>
                  {emr ? (
                    <div className="space-y-2">
                      {emr.chiefComplaint && (
                        <p className="text-xs text-gray-600">
                          <span className="font-semibold text-gray-700">Chief Complaint: </span>
                          {emr.chiefComplaint}
                        </p>
                      )}
                      {emr.physicalExamination && (
                        <p className="text-xs text-gray-600">
                          <span className="font-semibold text-gray-700">Physical Exam: </span>
                          {emr.physicalExamination}
                        </p>
                      )}
                      {emr.vitals?.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {Object.entries(emr.vitals[emr.vitals.length - 1])
                            .filter(([k]) => k !== 'recordedAt')
                            .map(([k, v]) => v ? (
                              <span key={k} className="text-xs bg-teal-50 text-teal-700 font-semibold px-2 py-0.5 rounded-full border border-teal-100">
                                {k.toUpperCase()}: {String(v)}
                              </span>
                            ) : null)
                          }
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">No EMR summary available</p>
                  )}
                </div>

                {/* Appointments */}
                <div className="bg-white border border-gray-200 rounded-xl p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600 mb-3 pb-2 border-b border-gray-100">
                    <Calendar className="w-3.5 h-3.5 text-teal-500" />
                    ALL APPOINTMENTS ({appointments.length})
                  </div>
                  {appointments.length === 0 ? (
                    <p className="text-xs text-gray-400">No appointments found</p>
                  ) : (
                    <div className="space-y-2">
                      {appointments.map(a => (
                        <div key={a._id}
                          className="flex items-center justify-between text-xs py-2 px-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <span className="text-gray-600 font-medium">
                            {new Date(a.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}
                          </span>
                          <span className="text-gray-500">{a.timeSlot}</span>
                          <span className="text-gray-500 truncate max-w-[150px]">{a.reason || 'Consultation'}</span>
                          <span className={`font-bold px-2 py-0.5 rounded-full text-xs capitalize ${STATUS_PILL[a.status] || 'bg-gray-100 text-gray-500'}`}>
                            {a.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            )}
          </>
        )}
      </div>
    </div>

    {showWebcam && (
      <WebcamCaptureModal
        onClose={() => setShowWebcam(false)}
        onCapture={(base64) => { setShowWebcam(false); savePhoto(base64); }}
      />
    )}
    </>
  );
}
