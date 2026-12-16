// client/src/pages/receptionist/tabs/RecepPatientDetails.jsx
import { useState, useEffect, useRef } from 'react';
import { Search, RefreshCw, Upload, Camera, Edit2, Loader2, X, Save, User, Phone, Mail, MapPin, Shield, Activity, Calendar } from 'lucide-react';
import api from '../../../utils/api';
import toast from 'react-hot-toast';
import WebcamCaptureModal from '../../../components/common/WebcamCaptureModal';

export default function RecepPatientDetails() {
  const [patients,  setPatients]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [selected,  setSelected]  = useState(null);
  const [detail,    setDetail]    = useState(null);
  const [detLoading,setDetLoading]= useState(false);
  const [total,     setTotal]     = useState(0);
  const [page,      setPage]      = useState(1);
  const [editing,   setEditing]   = useState(false);
  const [editForm,  setEditForm]  = useState({});
  const [saving,    setSaving]    = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [showWebcam,setShowWebcam]= useState(false);
  const fileRef = useRef();

  useEffect(() => { fetchPatients(); }, [page]); // eslint-disable-line

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/doctors/patients?page=${page}&limit=15&search=${search}`);
      setPatients(data.users || []);
      setTotal(data.total || 0);
    } catch {}
    setLoading(false);
  };

  const handleSearch = () => { setPage(1); fetchPatients(); };

  // Only the fields this form edits — NOT the whole user document (the old code
  // PUT back _id, createdAt, nested address objects, etc., which the API rejected).
  const toEditForm = (p = {}) => ({
    name:       p.name || '',
    phone:      p.phone || '',
    email:      p.email || '',
    gender:     p.gender || '',
    bloodGroup: p.bloodGroup || '',
    dateOfBirth: p.dateOfBirth ? String(p.dateOfBirth).slice(0, 10) : '',
    street:     p.address?.street  || '',
    city:       p.address?.city    || '',
    state:      p.address?.state   || '',
    zipCode:    p.address?.zipCode || '',
    country:    p.address?.country || 'India',
  });

  const selectPatient = async (p) => {
    setSelected(p);
    setEditing(false);
    setDetLoading(true);
    try {
      const { data } = await api.get(`/doctors/patients/${p._id}`);
      setDetail(data);
      setEditForm(toEditForm(data.patient || p));
    } catch {
      setDetail({ patient: p, emr: null, appointments: [] });
      setEditForm(toEditForm(p));
    }
    setDetLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { street, city, state, zipCode, country, ...basic } = editForm;
      const { data } = await api.put(`/doctors/patients/${selected._id}`, {
        ...basic,
        address: { street, city, state, zipCode, country },
      });
      const updated = data.patient || { ...selected, ...basic, address: { street, city, state, zipCode, country } };
      setSelected(updated);
      setPatients(ps => ps.map(p => p._id === selected._id ? { ...p, ...updated } : p));
      setDetail(d => ({ ...d, patient: updated }));
      toast.success('Patient updated!');
      setEditing(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    setSaving(false);
  };

  // ── Profile photo: file upload or webcam capture, both saved as base64 ──
  const savePhoto = async (base64) => {
    if (!selected?._id) return;
    setPhotoBusy(true);
    try {
      await api.put(`/doctors/patients/${selected._id}`, { profileImage: base64 });
      const updated = { ...selected, profileImage: base64 };
      setSelected(updated);
      setPatients(ps => ps.map(p => p._id === selected._id ? updated : p));
      setDetail(d => ({ ...d, patient: updated }));
      toast.success('Photo updated!');
    } catch { toast.error('Could not save photo'); }
    setPhotoBusy(false);
  };

  const handleFilePicked = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please choose an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return; }
    const reader = new FileReader();
    reader.onload = () => savePhoto(reader.result);
    reader.onerror = () => toast.error('Could not read that file');
    reader.readAsDataURL(file);
  };

  const patient     = detail?.patient   || selected;
  const emr         = detail?.emr;
  const appointments= detail?.appointments || [];
  const patientId   = `P${String(patient?.patientId || patients.findIndex(p=>p._id===selected?._id)+1).padStart(6,'0')}`;
  const totalPages  = Math.ceil(total / 15);

  return (
    <>
    <div className="flex h-full">
      {/* ── Left: Patient list ── */}
      <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col flex-shrink-0">
        {/* Header */}
        <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 bg-teal-600 text-white">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4" />
            <span className="text-sm font-bold">Patients</span>
            <span className="ml-auto text-xs bg-white/20 px-2 py-0.5 rounded-full">{total} total</span>
          </div>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-gray-100 dark:border-gray-700">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleSearch()}
                placeholder="Search by name, mobile, or patient ID"
                className="w-full pl-8 pr-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-xs bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400" />
            </div>
            <button onClick={handleSearch} className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors">Search</button>
            <button onClick={() => { setSearch(''); setPage(1); fetchPatients(); }} className="p-2 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-500">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-teal-500" /></div>
          ) : patients.map((p, i) => (
            <button key={p._id||i} onClick={() => selectPatient(p)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-50 dark:border-gray-700 ${selected?._id===p._id?'bg-teal-50 dark:bg-teal-900/20':''}`}>
              <div className="w-9 h-9 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-600 flex items-center justify-center flex-shrink-0">
                {p.profileImage
                  ? <img src={p.profileImage} alt={p.name} className="w-full h-full object-cover" />
                  : <User className="w-4 h-4 text-gray-400" />
                }
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-gray-800 dark:text-white truncate">{p.name}</p>
                  <span className="text-xs bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 font-mono font-bold px-1.5 py-0.5 rounded flex-shrink-0 ml-1">
                    P{String(i+1+(page-1)*15).padStart(6,'0')}
                  </span>
                </div>
                <p className="text-xs text-gray-400 truncate">{p.phone || p.email}</p>
              </div>
            </button>
          ))}
          {!loading && patients.length === 0 && (
            <p className="text-center text-xs text-gray-400 py-8">No patients found</p>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-3 py-2 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
            <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="text-xs text-teal-600 disabled:text-gray-300 font-semibold">← Prev</button>
            <span className="text-xs text-gray-400">{page} / {totalPages}</span>
            <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className="text-xs text-teal-600 disabled:text-gray-300 font-semibold">Next →</button>
          </div>
        )}
      </div>

      {/* ── Right: Patient detail ── */}
      <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900">
        {!selected ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <User className="w-14 h-14 mb-3 text-gray-200" />
            <p className="text-sm font-medium">Select a patient to view details</p>
          </div>
        ) : detLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-7 h-7 animate-spin text-teal-500" /></div>
        ) : (
          <div>
            {/* Patient header */}
            <div className="bg-teal-600 text-white px-5 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-white/20 flex items-center justify-center flex-shrink-0">
                    {patient?.profileImage
                      ? <img src={patient.profileImage} alt={patient.name} className="w-full h-full object-cover" />
                      : <User className="w-6 h-6 text-white" />
                    }
                  </div>
                  <div>
                    <h2 className="text-base font-bold">{patient?.name}</h2>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs bg-white/20 px-2 py-0.5 rounded font-mono font-bold">{patientId}</span>
                      <span className="text-xs text-teal-100 capitalize">{patient?.bloodGroup || 'Unknown'}</span>
                      <span className="text-xs text-teal-100 capitalize">{patient?.gender || '—'}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  {patient?.createdAt && (
                    <span className="text-xs text-teal-100">Created: {new Date(patient.createdAt).toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true})}</span>
                  )}
                  <button onClick={()=>fileRef.current?.click()} disabled={photoBusy} className="flex items-center gap-1 bg-white/20 hover:bg-white/30 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50">
                    {photoBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />} Upload
                  </button>
                  <button onClick={()=>setShowWebcam(true)} disabled={photoBusy} className="flex items-center gap-1 bg-white/20 hover:bg-white/30 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50">
                    <Camera className="w-3.5 h-3.5" /> Webcam
                  </button>
                  <button onClick={()=>setEditing(e=>!e)} className="flex items-center gap-1 bg-white text-teal-600 hover:bg-teal-50 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors">
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>
              </div>
            </div>

            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFilePicked} />

            {/* Edit form */}
            {editing && (
              <div className="mx-4 mt-4 bg-white dark:bg-gray-800 border border-teal-200 rounded-2xl p-4">
                <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-3">Edit Patient Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                  {[
                    {l:'Name',    k:'name',   t:'text'  },
                    {l:'Phone',   k:'phone',  t:'tel'   },
                    {l:'Email',   k:'email',  t:'email' },
                    {l:'Gender',  k:'gender', t:'select', opts:['male','female','other'] },
                    {l:'Blood',   k:'bloodGroup', t:'select', opts:['A+','A-','B+','B-','AB+','AB-','O+','O-'] },
                    {l:'DOB',     k:'dateOfBirth', t:'date' },
                    {l:'Street',  k:'street',  t:'text' },
                    {l:'City',    k:'city',    t:'text' },
                    {l:'State',   k:'state',   t:'text' },
                    {l:'Zip Code',k:'zipCode', t:'text' },
                    {l:'Country', k:'country', t:'text' },
                  ].map(({l,k,t,opts})=>(
                    <div key={k}>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">{l}</label>
                      {t==='select'
                        ? <select value={editForm[k]||''} onChange={e=>setEditForm(f=>({...f,[k]:e.target.value}))}
                            className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400 cursor-pointer">
                            <option value="">Select</option>
                            {opts.map(o=><option key={o} value={o}>{o}</option>)}
                          </select>
                        : <input type={t} value={editForm[k]||''} onChange={e=>setEditForm(f=>({...f,[k]:e.target.value}))}
                            className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400" />
                      }
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button onClick={handleSave} disabled={saving}
                    className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-4 py-2 rounded-lg text-sm disabled:opacity-60 transition-colors">
                    {saving?<Loader2 className="w-3.5 h-3.5 animate-spin"/>:<Save className="w-3.5 h-3.5"/>} Save
                  </button>
                  <button onClick={()=>setEditing(false)} className="flex items-center gap-1.5 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold px-4 py-2 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700">
                    <X className="w-3.5 h-3.5"/> Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="p-4 space-y-4">
              {/* Contact + Address */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
                  <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-1.5 mb-3">
                    <Phone className="w-3.5 h-3.5 text-teal-500" /> CONTACT INFORMATION
                  </h3>
                  {[
                    { label:'Mobile',          value:patient?.phone               },
                    { label:'Email',           value:patient?.email               },
                    { label:'Assigned Doctor', value:patient?.assignedDoctor      },
                    { label:'DOB',             value:patient?.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}) : '—' },
                    { label:'Age',             value:patient?.dateOfBirth ? `${new Date().getFullYear()-new Date(patient.dateOfBirth).getFullYear()} years` : '—' },
                  ].map(({label,value})=>value&&(
                    <div key={label} className="flex justify-between py-1.5 border-b border-gray-50 dark:border-gray-700 last:border-0">
                      <span className="text-xs text-gray-400">{label}</span>
                      <span className="text-xs font-semibold text-gray-800 dark:text-white text-right max-w-[60%] truncate">{value||'—'}</span>
                    </div>
                  ))}
                </div>
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
                  <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-1.5 mb-3">
                    <MapPin className="w-3.5 h-3.5 text-teal-500" /> ADDRESS
                  </h3>
                  {[
                    { label:'Street', value: patient?.address?.street   || patient?.streetAddress },
                    { label:'City',   value: patient?.address?.city     || patient?.city          },
                    { label:'State',  value: patient?.address?.state    || patient?.state         },
                    { label:'Zip Code',value:patient?.address?.zipCode  || patient?.zipCode       },
                    { label:'Country',value: patient?.address?.country  || patient?.country       },
                  ].filter(r=>r.value).map(({label,value})=>(
                    <div key={label} className="flex justify-between py-1.5 border-b border-gray-50 dark:border-gray-700 last:border-0">
                      <span className="text-xs text-gray-400">{label}</span>
                      <span className="text-xs font-semibold text-gray-800 dark:text-white text-right">{value}</span>
                    </div>
                  ))}
                  {!patient?.address?.street && !patient?.streetAddress && (
                    <p className="text-xs text-gray-400">No address provided</p>
                  )}
                </div>
              </div>

              {/* Insurance */}
              {patient?.insurance?.policyNumber && (
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
                  <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-1.5 mb-3">
                    <Shield className="w-3.5 h-3.5 text-teal-500" /> INSURANCE DETAILS
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-2">
                    {[
                      { label:'Policy Number',      value:patient.insurance.policyNumber      },
                      { label:'ABHA Number',         value:patient.insurance.abhaNumber        },
                      { label:'Certificate No.',     value:patient.insurance.certificateNumber },
                      { label:'Sum Insured',         value:patient.insurance.sumInsured ? `₹${patient.insurance.sumInsured}` : '—' },
                      { label:'Company / TPA ID',    value:patient.insurance.companyTPA        },
                      { label:'Insurance Start Date',value:patient.insurance.startDate ? new Date(patient.insurance.startDate+'T00:00:00').toLocaleDateString('en-IN') : '—' },
                    ].map(({label,value})=>(
                      <div key={label} className="flex justify-between py-1">
                        <span className="text-xs text-gray-400">{label}</span>
                        <span className="text-xs font-semibold text-gray-800 dark:text-white">{value||'—'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Medical Details */}
              {patient?.medicalHistory && (
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
                  <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-1.5 mb-3">
                    <Activity className="w-3.5 h-3.5 text-teal-500" /> MEDICAL DETAILS
                  </h3>
                  <div className="space-y-2">
                    {[
                      { label:'Drug Allergies',    value:patient.medicalHistory.drugAllergies     },
                      { label:'General Allergies', value:patient.medicalHistory.generalAllergies  },
                      { label:'Current Medications',value:patient.medicalHistory.currentMedication},
                      { label:'Past Medical History',value:patient.medicalHistory.pastMedicalHistory },
                      { label:'General Medical History',value:patient.medicalHistory.generalHistory },
                    ].map(({label,value})=>{
                      const tags = Array.isArray(value) ? value : (value ? [value] : []);
                      return (
                        <div key={label} className="flex items-start justify-between py-1.5 border-b border-gray-50 dark:border-gray-700 last:border-0">
                          <span className="text-xs text-gray-400 w-40 flex-shrink-0">{label}</span>
                          <div className="flex flex-wrap gap-1 justify-end">
                            {tags.length > 0
                              ? tags.map((t,i)=><span key={i} className="text-xs bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full font-medium">{t}</span>)
                              : <span className="text-xs text-gray-400">—</span>
                            }
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* EMR */}
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
                <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-1.5 mb-3">
                  <Activity className="w-3.5 h-3.5 text-teal-500" /> EMR OVERVIEW
                </h3>
                {emr ? (
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { l:'Chief Complaint', v:emr.chiefComplaint },
                      { l:'Diagnosis',       v:emr.diagnosis      },
                      { l:'Blood Pressure',  v:emr.vitalSigns?.bloodPressure||emr.bloodPressure },
                      { l:'Weight',          v:emr.vitalSigns?.weight||emr.weight },
                    ].filter(x=>x.v).map(({l,v})=>(
                      <div key={l} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                        <p className="text-xs text-gray-400 mb-0.5">{l}</p>
                        <p className="text-sm font-semibold text-gray-800 dark:text-white">{v}</p>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-xs text-gray-400">No EMR summary available</p>}
              </div>

              {/* Appointments */}
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
                <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-1.5 mb-3">
                  <Calendar className="w-3.5 h-3.5 text-teal-500" /> ALL APPOINTMENTS ({appointments.length})
                </h3>
                {appointments.length === 0 ? (
                  <p className="text-xs text-gray-400">No appointments found</p>
                ) : (
                  <div className="space-y-2">
                    {appointments.map((a,i)=>(
                      <div key={a._id||i} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-700 last:border-0">
                        <div>
                          <p className="text-xs font-semibold text-gray-800 dark:text-white">{a.department||'Consultation'}</p>
                          <p className="text-xs text-gray-400">{a.date?new Date(a.date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):a.createdAt?new Date(a.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'—'}</p>
                        </div>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${
                          a.status==='completed'?'bg-green-100 text-green-700':
                          a.status==='approved'?'bg-blue-100 text-blue-700':
                          a.status==='cancelled'?'bg-red-100 text-red-600':
                          'bg-yellow-100 text-yellow-700'
                        }`}>{a.status||'pending'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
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
