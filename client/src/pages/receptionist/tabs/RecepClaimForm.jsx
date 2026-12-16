// client/src/pages/receptionist/tabs/RecepClaimForm.jsx
import { useState, useEffect } from 'react';
import { Search, Printer, Save, Plus, Loader2, FileText, ChevronDown, CheckSquare, X } from 'lucide-react';
import api from '../../../utils/api';
import toast from 'react-hot-toast';

const ICD10_CODES = [
  'A00 - Cholera','A01 - Typhoid','A09 - Diarrhoea','B01 - Varicella','B15 - Hepatitis A',
  'C00 - Malignant neoplasm of lip','D50 - Iron deficiency anaemia','E10 - Type 1 diabetes',
  'E11 - Type 2 diabetes','G40 - Epilepsy','I10 - Essential hypertension',
  'I20 - Angina pectoris','I21 - Acute myocardial infarction','I25 - Chronic ischaemic heart disease',
  'I50 - Heart failure','J00 - Acute nasopharyngitis','J06 - Acute upper respiratory infection',
  'J18 - Pneumonia','J44 - Chronic obstructive pulmonary disease','K21 - GERD',
  'K35 - Acute appendicitis','K80 - Cholelithiasis','M54 - Dorsalgia','N18 - Chronic kidney disease',
  'N40 - Benign prostatic hyperplasia','O80 - Normal delivery','S72 - Fracture of femur',
];

const DOCUMENT_CHECKLIST = [
  'Claim Form duly signed','Original Pre-authorisation request',
  'Copy of Pre-authorisation approval letter','Copy of Photo ID Card of patient (Verified by hospital)',
  'Hospital Discharge summary','Operation Theatre Notes',
  'Hospital main bill','Hospital break-up bill',
  'Investigation reports','CT/MRI/USG/HPE investigation reports',
  "Doctor's reference slip for investigation",'ECG',
  'Pharmacy bills','MLC reports & Police FIR',
  'Original death summary (if applicable)','Any other',
];

const EMPTY_HOSPITAL = {
  hospitalName:'', hospitalId:'', treatingDoctor:'', qualification:'',
  hospitalType:'network', registrationNo:'', phoneNo:'',
};
const EMPTY_PATIENT = {
  patientName:'', ipRegNo:'', gender:'male', ageYears:'', ageMonths:'',
  dateOfBirth:'', dateOfAdmission:'', timeOfAdmission:'', dateOfDischarge:'',
  timeOfDischarge:'', typeOfAdmission:'Planned', dischargeStatus:'Discharge to Home',
  totalClaimedAmount:'0000000',
};
const EMPTY_AILMENT = {
  primaryDiagnosis:'', primaryDesc:'',
  additionalDiagnosis:'', additionalDesc:'',
  comorbidity1:'', comorbidity1Desc:'',
  comorbidity2:'', comorbidity2Desc:'',
  procedure1:'', procedure1Desc:'',
  procedure2:'', procedure2Desc:'',
  procedure3:'', procedure3Desc:'',
  detailsOfProcedure:'',
  preAuthorisationObtained:'no',
  reasonForNoAuth:'',
  hospitalisationDueToInjury:'no',
};

export default function RecepClaimForm() {
  const [formType,  setFormType]  = useState('Form B');
  const [viewMode,  setViewMode]  = useState('new'); // 'new' | 'saved'
  const [hospital,  setHospital]  = useState(EMPTY_HOSPITAL);
  const [patient,   setPatient]   = useState(EMPTY_PATIENT);
  const [ailment,   setAilment]   = useState(EMPTY_AILMENT);
  const [checklist, setChecklist] = useState({});
  const [nonNetwork,setNonNetwork]= useState({ address:'', aarogyasriNo:'' });
  const [search,    setSearch]    = useState('');
  const [patients,  setPatients]  = useState([]);
  const [searchRes, setSearchRes] = useState([]);
  const [saving,    setSaving]    = useState(false);
  const [savedForms,setSavedForms]= useState([]);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    // Load hospital settings
    api.get('/admin/settings').then(({ data }) => {
      if (data.success && data.settings) {
        setHospital(h => ({
          ...h,
          hospitalName: data.settings.hospitalName || '',
          phoneNo:      data.settings.phone || '',
          hospitalId:   data.settings.hospitalId || 'HOSP001',
          registrationNo: data.settings.registrationNo || '',
        }));
      }
    }).catch(() => {});
    // Load saved forms
    api.get('/claim-forms').then(({data}) => setSavedForms(data.forms||[])).catch(()=>{});
  }, []);

  const handlePatientSearch = async (val) => {
    setSearch(val);
    if (val.trim().length < 2) { setSearchRes([]); return; }
    try {
      const { data } = await api.get(`/doctors/patients?search=${val}&limit=5`);
      setSearchRes(data.users || []);
    } catch {}
  };

  const selectPatient = (p) => {
    const dob = p.dateOfBirth ? new Date(p.dateOfBirth) : null;
    const age = dob ? new Date().getFullYear() - dob.getFullYear() : '';
    setPatient(prev => ({
      ...prev,
      patientName: p.name,
      dateOfBirth: p.dateOfBirth || '',
      gender:      (p.gender||'male').toLowerCase(),
      ageYears:    String(age),
    }));
    setSearch(p.name);
    setSearchRes([]);
  };

  const updH = k => e => setHospital(h=>({...h,[k]:e.target.value}));
  const updP = k => e => setPatient(p=>({...p,[k]:e.target.value}));
  const updA = k => e => setAilment(a=>({...a,[k]:e.target.value}));
  const toggleCheck = (doc) => setChecklist(c=>({...c,[doc]:!c[doc]}));

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { formType, hospital, patient, ailment, checklist, nonNetwork, createdAt: new Date().toISOString() };
      await api.post('/claim-forms', payload);
      toast.success('Claim form saved!');
      setSavedForms(f => [payload, ...f]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save the claim form. Please try again.');
    }
    setSaving(false);
  };

  const handlePrint = () => window.print();

  const FIELD = (label, val, onChange, type='text', opts=null, required=false) => (
    <div>
      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {opts ? (
        <select value={val} onChange={onChange}
          className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400 cursor-pointer">
          {opts.map(o=><option key={o} value={o}>{o}</option>)}
        </select>
      ) : type === 'textarea' ? (
        <textarea rows={3} value={val} onChange={onChange} placeholder={label}
          className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400 resize-none" />
      ) : (
        <input type={type} value={val} onChange={onChange} placeholder={label}
          className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400" />
      )}
    </div>
  );

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900 overflow-y-auto">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-5 py-3 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-bold text-gray-800 dark:text-white">Claim Form</h1>
          {/* Form type selector */}
          <div className="relative">
            <select value={formType} onChange={e=>setFormType(e.target.value)}
              className="border border-gray-200 dark:border-gray-600 rounded-lg pl-3 pr-7 py-1.5 text-xs font-semibold bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400 cursor-pointer appearance-none">
              {['Form A','Form B'].map(f=><option key={f}>{f}</option>)}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none text-gray-400"/>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handlePrint}
            className="flex items-center gap-1.5 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-60 transition-colors">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <Save className="w-3.5 h-3.5"/>} Save Form
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-5 py-2 flex gap-2 sticky top-12 z-10">
        <button onClick={()=>setViewMode('new')}
          className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${viewMode==='new'?'bg-teal-600 text-white':'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
          <Plus className="w-3.5 h-3.5"/> New Form
        </button>
        <button onClick={()=>setViewMode('saved')}
          className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${viewMode==='saved'?'bg-teal-600 text-white':'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
          <FileText className="w-3.5 h-3.5"/> Saved Forms
        </button>
      </div>

      {/* Saved forms view */}
      {viewMode === 'saved' && (
        <div className="p-5">
          {savedForms.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <FileText className="w-10 h-10 mx-auto mb-2 text-gray-200"/>
              <p className="text-sm">No saved forms yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {savedForms.map((f, i) => (
                <div key={i} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white">{f.patient?.patientName || 'Unknown Patient'}</p>
                    <p className="text-xs text-gray-400">{f.formType} · {f.createdAt ? new Date(f.createdAt).toLocaleDateString('en-IN') : '—'}</p>
                  </div>
                  <button onClick={() => { setPatient(f.patient||EMPTY_PATIENT); setHospital(f.hospital||EMPTY_HOSPITAL); setAilment(f.ailment||EMPTY_AILMENT); setChecklist(f.checklist||{}); setViewMode('new'); }}
                    className="text-xs text-teal-600 font-semibold hover:underline">Open</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* New form content */}
      {viewMode === 'new' && (
        <div className="p-5 max-w-3xl mx-auto w-full space-y-4">

          {/* Search patient */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
            <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-1.5 mb-3">
              <Search className="w-3.5 h-3.5 text-teal-500"/> Search Patient
            </h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"/>
              <input value={search} onChange={e=>handlePatientSearch(e.target.value)} placeholder="Search by name, mobile, or UHID..."
                className="w-full pl-9 pr-4 py-2.5 border border-gray-200 dark:border-gray-600 rounded-xl text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400"/>
              {searchRes.length > 0 && (
                <div className="absolute top-full left-0 right-0 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl shadow-lg z-30 mt-1 overflow-hidden">
                  {searchRes.map(p=>(
                    <button key={p._id} onClick={()=>selectPatient(p)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-600 text-left transition-colors">
                      <div className="w-7 h-7 rounded-full bg-teal-100 flex items-center justify-center text-teal-600 text-xs font-bold">{p.name?.[0] || '?'}</div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800 dark:text-white">{p.name}</p>
                        <p className="text-xs text-gray-400">{p.phone} · {p.email}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* A. Hospital Details */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
            <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-2 mb-4">
              <span className="w-5 h-5 rounded bg-teal-600 text-white text-xs flex items-center justify-center font-bold">A</span>
              Hospital Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FIELD('Hospital Name *', hospital.hospitalName, updH('hospitalName'), 'text', null, true)}
              {FIELD('Hospital ID *',  hospital.hospitalId,   updH('hospitalId'),   'text', null, true)}
              {FIELD('Treating Doctor *', hospital.treatingDoctor, updH('treatingDoctor'),'text',null,true)}
              {FIELD('Qualification *', hospital.qualification, updH('qualification'),'text',null,true)}
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Hospital Type *</label>
                <div className="flex gap-4 pt-1.5">
                  {['network','non-network'].map(t=>(
                    <label key={t} className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="hospitalType" value={t} checked={hospital.hospitalType===t} onChange={updH('hospitalType')} className="accent-teal-600"/>
                      <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">{t==='non-network'?'Non-Network':'Network'}</span>
                    </label>
                  ))}
                </div>
              </div>
              {FIELD('Registration No. *', hospital.registrationNo, updH('registrationNo'),'text',null,true)}
              {FIELD('Phone No. *', hospital.phoneNo, updH('phoneNo'), 'tel', null, true)}
            </div>
          </div>

          {/* B. Patient Details */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
            <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-2 mb-4">
              <span className="w-5 h-5 rounded bg-teal-600 text-white text-xs flex items-center justify-center font-bold">B</span>
              Patient Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FIELD('Patient Name * (Last, First, Middle)', patient.patientName, updP('patientName'),'text',null,true)}
              {FIELD('IP Registration Number *', patient.ipRegNo, updP('ipRegNo'),'text',null,true)}
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Gender *</label>
                <div className="flex gap-4 pt-1.5">
                  {['male','female'].map(g=>(
                    <label key={g} className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="gender" value={g} checked={patient.gender===g} onChange={updP('gender')} className="accent-teal-600"/>
                      <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">{g}</span>
                    </label>
                  ))}
                </div>
              </div>
              {FIELD('Age (Years) *', patient.ageYears, updP('ageYears'),'number',null,true)}
              {FIELD('Age (Months)', patient.ageMonths, updP('ageMonths'),'number')}
              {FIELD('Date of Birth *', patient.dateOfBirth, updP('dateOfBirth'),'date',null,true)}
              {FIELD('Date of Admission *', patient.dateOfAdmission, updP('dateOfAdmission'),'date',null,true)}
              {FIELD('Time of Admission *', patient.timeOfAdmission, updP('timeOfAdmission'),'time',null,true)}
              {FIELD('Date of Discharge *', patient.dateOfDischarge, updP('dateOfDischarge'),'date',null,true)}
              {FIELD('Time of Discharge *', patient.timeOfDischarge, updP('timeOfDischarge'),'time',null,true)}
              {FIELD('Type of Admission *', patient.typeOfAdmission, updP('typeOfAdmission'),'text',['Planned','Emergency','Day Care','Other'],true)}
              {FIELD('Discharge Status *', patient.dischargeStatus, updP('dischargeStatus'),'text',['Discharge to Home','Discharge Against Medical Advice','Referred to another hospital','Expired'],true)}
              {FIELD('Total Claimed Amount (₹) *', patient.totalClaimedAmount, updP('totalClaimedAmount'),'number',null,true)}
            </div>
          </div>

          {/* C. Ailment Details */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
            <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-2 mb-4">
              <span className="w-5 h-5 rounded bg-teal-600 text-white text-xs flex items-center justify-center font-bold">C</span>
              Ailment Details
            </h3>

            {/* Primary Diagnosis */}
            <div className="mb-3">
              <p className="text-xs font-bold text-gray-600 dark:text-gray-400 mb-2">Primary Diagnosis</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">ICD-10 Code</label>
                  <select value={ailment.primaryDiagnosis} onChange={updA('primaryDiagnosis')}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400 cursor-pointer">
                    <option value="">Select ICD-10 Code</option>
                    {ICD10_CODES.map(c=><option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                {FIELD('Description', ailment.primaryDesc, updA('primaryDesc'))}
              </div>
            </div>

            {/* Additional Diagnosis */}
            <div className="mb-3">
              <p className="text-xs font-bold text-gray-600 dark:text-gray-400 mb-2">Additional Diagnosis</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <select value={ailment.additionalDiagnosis} onChange={updA('additionalDiagnosis')}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400 cursor-pointer">
                    <option value="">Select ICD-10 Code</option>
                    {ICD10_CODES.map(c=><option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                {FIELD('Description', ailment.additionalDesc, updA('additionalDesc'))}
              </div>
            </div>

            {/* Co-morbidities */}
            <div className="mb-3">
              <p className="text-xs font-bold text-gray-600 dark:text-gray-400 mb-2">Co-morbidities</p>
              {[['comorbidity1','comorbidity1Desc'],['comorbidity2','comorbidity2Desc']].map(([k,d],i)=>(
                <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Co-morbidity {i+1} - ICD-10 Code</label>
                    <select value={ailment[k]} onChange={updA(k)}
                      className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400 cursor-pointer">
                      <option value="">Select ICD-10 Code</option>
                      {ICD10_CODES.map(c=><option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  {FIELD('Description', ailment[d], updA(d))}
                </div>
              ))}
            </div>

            {/* Procedures */}
            <div className="mb-3">
              <p className="text-xs font-bold text-gray-600 dark:text-gray-400 mb-2">Procedures</p>
              {[1,2,3].map(n=>(
                <div key={n} className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2">
                  {FIELD(`Procedure ${n} - ICD-10 PCS Code`, ailment[`procedure${n}`], updA(`procedure${n}`))}
                  {FIELD('Description', ailment[`procedure${n}Desc`], updA(`procedure${n}Desc`))}
                </div>
              ))}
            </div>

            {FIELD('Details of Procedure', ailment.detailsOfProcedure, updA('detailsOfProcedure'),'textarea')}

            {/* Pre-authorisation */}
            <div className="mt-3 border-t border-gray-100 dark:border-gray-700 pt-3">
              <p className="text-xs font-bold text-gray-600 dark:text-gray-400 mb-2">Pre-authorisation</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Pre-authorisation Obtained? *</label>
                  <div className="flex gap-4">
                    {['yes','no'].map(v=>(
                      <label key={v} className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="preAuth" value={v} checked={ailment.preAuthorisationObtained===v} onChange={updA('preAuthorisationObtained')} className="accent-teal-600"/>
                        <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">{v.charAt(0).toUpperCase()+v.slice(1)}</span>
                      </label>
                    ))}
                  </div>
                </div>
                {ailment.preAuthorisationObtained==='no' && FIELD('Reason for Not Obtaining Authorization', ailment.reasonForNoAuth, updA('reasonForNoAuth'))}
              </div>
            </div>

            {/* Hospitalisation due to injury */}
            <div className="mt-3 border-t border-gray-100 dark:border-gray-700 pt-3">
              <p className="text-xs font-bold text-gray-600 dark:text-gray-400 mb-2">Hospitalisation Due to Injury</p>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Is hospitalisation due to injury? *</label>
                <div className="flex gap-4">
                  {['yes','no'].map(v=>(
                    <label key={v} className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="injury" value={v} checked={ailment.hospitalisationDueToInjury===v} onChange={updA('hospitalisationDueToInjury')} className="accent-teal-600"/>
                      <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">{v.charAt(0).toUpperCase()+v.slice(1)}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* D. Document Checklist */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
            <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-2 mb-4">
              <span className="w-5 h-5 rounded bg-teal-600 text-white text-xs flex items-center justify-center font-bold">D</span>
              Document Checklist
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DOCUMENT_CHECKLIST.map(doc=>(
                <label key={doc} className="flex items-center gap-2 p-2.5 border border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <input type="checkbox" checked={!!checklist[doc]} onChange={()=>toggleCheck(doc)} className="accent-teal-600 w-3.5 h-3.5"/>
                  <span className="text-xs text-gray-700 dark:text-gray-300">{doc}</span>
                </label>
              ))}
            </div>
          </div>

          {/* E. Non-Network Hospital Details */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
            <h3 className="text-xs font-bold text-gray-700 dark:text-white flex items-center gap-2 mb-3">
              <span className="w-5 h-5 rounded bg-gray-400 text-white text-xs flex items-center justify-center font-bold">E</span>
              Non-Network Hospital Details
            </h3>
            {hospital.hospitalType !== 'non-network' ? (
              <div className="text-center py-6 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <p className="text-xs text-gray-400">This section is only applicable for Non-Network Hospitals</p>
                <p className="text-xs text-gray-400 mt-1">Please select 'Non-Network' as Hospital Type in Section A to fill those details</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FIELD('Hospital Address', nonNetwork.address, e=>setNonNetwork(n=>({...n,address:e.target.value})),'textarea')}
                {FIELD('Aarogyasri Number', nonNetwork.aarogyasriNo, e=>setNonNetwork(n=>({...n,aarogyasriNo:e.target.value})))}
              </div>
            )}
          </div>

          {/* Declaration */}
          <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            <p className="font-bold text-gray-700 dark:text-gray-300 mb-1">DECLARATION BY THE HOSPITAL</p>
            <p>We hereby declare that the information furnished in this Claim Form is true & correct to the best of our knowledge and belief. If we have made any false or untrue statement, suppression or concealment of any material fact, our right to claim under this policy shall be forfeited.</p>
          </div>

          {/* Save button */}
          <div className="flex justify-end pb-4">
            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-2.5 rounded-xl text-sm disabled:opacity-60 transition-colors">
              {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>}
              Save {formType}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
