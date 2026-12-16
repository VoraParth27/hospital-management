// client/src/pages/receptionist/tabs/RecepPatientRegistration.jsx
import { useState, useRef } from 'react';
import { CheckCircle, Plus, Camera, Upload, Loader2, Shield, User } from 'lucide-react';
import api from '../../../utils/api';
import toast from 'react-hot-toast';
import WebcamCaptureModal from '../../../components/common/WebcamCaptureModal';

const BLOOD_GROUPS  = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const GENDERS       = ['Male','Female','Other'];
const DEPARTMENTS   = ['Cardiology','Neurology','Orthopedics','Pediatrics','General Medicine','Gynecology','Dermatology','Ophthalmology'];

const STEP_LABELS = ['Patient Details','Insurance Details','Photo & Review'];

const EMPTY_STEP1 = {
  firstName:'', lastName:'', phone:'', dateOfBirth:'', gender:'', bloodGroup:'', email:'',
  streetAddress:'', city:'', state:'', country:'India', zipCode:'',
  assignedDoctor:'',
  medicalNotes:'',
  drugAllergies:[], generalAllergies:[], currentMedication:[],
  pastMedicalHistory:'',
};

const EMPTY_STEP2 = {
  policyNumber:'', certificateNumber:'', companyTPA:'', abhaNumber:'',
  insuranceStartDate:'', sumInsured:'',
};

export default function RecepPatientRegistration() {
  const [step,    setStep]    = useState(1);
  const [step1,   setStep1]   = useState(EMPTY_STEP1);
  const [step2,   setStep2]   = useState(EMPTY_STEP2);
  const [photo,   setPhoto]   = useState(null);
  const [showWebcam, setShowWebcam] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [success, setSuccess] = useState(null);

  // Tags state helpers
  const [drugInput, setDrugInput]   = useState('');
  const [allergyInput, setAllergyInput] = useState('');
  const [medInput, setMedInput]     = useState('');

  const fileRef = useRef();

  const upd1 = k => e => setStep1(f => ({ ...f, [k]: e.target.value }));
  const upd2 = k => e => setStep2(f => ({ ...f, [k]: e.target.value }));

  const addTag = (field, val, setVal) => {
    if (!val.trim()) return;
    setStep1(f => ({ ...f, [field]: [...f[field], val.trim()] }));
    setVal('');
  };

  const removeTag = (field, i) => {
    setStep1(f => ({ ...f, [field]: f[field].filter((_,j) => j !== i) }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result);
    reader.readAsDataURL(file);
  };

  const validateStep1 = () => {
    if (!step1.firstName.trim()) { toast.error('First name required'); return false; }
    if (!step1.lastName.trim())  { toast.error('Last name required');  return false; }
    if (!step1.phone.trim())     { toast.error('Phone number required'); return false; }
    if (!step1.dateOfBirth)      { toast.error('Date of birth required'); return false; }
    if (!step1.gender)           { toast.error('Gender required'); return false; }
    if (!step1.streetAddress)    { toast.error('Street address required'); return false; }
    if (!step1.city)             { toast.error('City required'); return false; }
    if (!step1.state)            { toast.error('State required'); return false; }
    if (!step1.country)          { toast.error('Country required'); return false; }
    if (!step1.zipCode)          { toast.error('Zip code required'); return false; }
    return true;
  };

  const handleComplete = async () => {
    setSaving(true);
    try {
      const payload = {
        name: `${step1.firstName} ${step1.lastName}`,
        phone: step1.phone, email: step1.email,
        gender: step1.gender.toLowerCase(),
        bloodGroup: step1.bloodGroup,
        dateOfBirth: step1.dateOfBirth,
        address: { street:step1.streetAddress, city:step1.city, state:step1.state, country:step1.country, zipCode:step1.zipCode },
        insurance: { policyNumber:step2.policyNumber, certificateNumber:step2.certificateNumber, companyTPA:step2.companyTPA, abhaNumber:step2.abhaNumber, startDate:step2.insuranceStartDate, sumInsured:step2.sumInsured },
        medicalHistory: { drugAllergies:step1.drugAllergies, generalAllergies:step1.generalAllergies, currentMedication:step1.currentMedication, pastMedicalHistory:step1.pastMedicalHistory },
        medicalNotes: step1.medicalNotes,
        assignedDoctor: step1.assignedDoctor,
        profileImage: photo,
        role: 'patient',
        isActive: true,
        password: step1.phone + '@Krushnam',
      };
      const { data } = await api.post('/admin/users', payload);
      if (data.success) {
        setSuccess(data.user);
        toast.success('Patient registered successfully!');
      } else {
        toast.error(data.message || 'Registration failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    }
    setSaving(false);
  };

  const resetForm = () => {
    setStep(1); setStep1(EMPTY_STEP1); setStep2(EMPTY_STEP2);
    setPhoto(null); setSuccess(null);
  };

  // ── Step indicator ──
  const StepIndicator = () => (
    <div className="flex items-center justify-center gap-0 mb-8">
      {STEP_LABELS.map((label, i) => {
        const n = i + 1;
        const done = step > n;
        const active = step === n;
        return (
          <div key={n} className="flex items-center">
            <div className="flex flex-col items-center">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                done   ? 'bg-teal-500 border-teal-500 text-white'
                :active ? 'bg-teal-600 border-teal-600 text-white'
                :'bg-white border-gray-300 text-gray-400'
              }`}>
                {done ? <CheckCircle className="w-3.5 h-3.5" /> : n}
              </div>
            </div>
            {i < STEP_LABELS.length - 1 && (
              <div className={`w-16 h-0.5 mx-1 ${step > n ? 'bg-teal-500' : 'bg-gray-300'}`} />
            )}
          </div>
        );
      })}
    </div>
  );

  // ── Success Screen ──
  if (success) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-50 dark:bg-gray-900 p-8">
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-8 max-w-md w-full text-center shadow-lg">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-1">Patient Registered!</h2>
          <p className="text-sm text-gray-500 mb-2">{success.name}</p>
          <p className="text-xs text-teal-600 font-mono font-bold mb-4">Default Password: {step1.phone}@Krushnam</p>
          <div className="grid grid-cols-2 gap-3 text-left mb-5">
            {[['Name', success.name], ['Email', success.email], ['Phone', success.phone], ['Role', success.role]].map(([l,v]) => (
              <div key={l} className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-0.5">{l}</p>
                <p className="text-sm font-semibold text-gray-800 dark:text-white capitalize">{v}</p>
              </div>
            ))}
          </div>
          <button onClick={resetForm} className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors">
            Register Another Patient
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
    <div className="h-full overflow-y-auto bg-gray-50 dark:bg-gray-900 py-6 px-4">
      <div className="max-w-2xl mx-auto">
        <StepIndicator />

        {/* ── STEP 1: Patient Details ── */}
        {step === 1 && (
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6">
            <h2 className="text-base font-bold text-gray-800 dark:text-white mb-5 flex items-center gap-2">
              <User className="w-4 h-4 text-teal-500" /> Patient Details
            </h2>

            {/* Row 1 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              {[
                { label:'FIRST NAME *', key:'firstName', type:'text', ph:'Enter first name'  },
                { label:'LAST NAME *',  key:'lastName',  type:'text', ph:'Enter last name'   },
                { label:'PHONE NUMBER *',key:'phone',    type:'tel',  ph:'Enter phone number' },
              ].map(({ label, key, type, ph }) => (
                <div key={key}>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">{label}</label>
                  <input type={type} value={step1[key]} onChange={upd1(key)} placeholder={ph}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </div>
              ))}
            </div>

            {/* Row 2 */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">DATE OF BIRTH *</label>
                <input type="date" value={step1.dateOfBirth} onChange={upd1('dateOfBirth')}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">GENDER *</label>
                <select value={step1.gender} onChange={upd1('gender')}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer">
                  <option value="">Select gender</option>
                  {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">BLOOD GROUP</label>
                <select value={step1.bloodGroup} onChange={upd1('bloodGroup')}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer">
                  <option value="">Select blood group</option>
                  {BLOOD_GROUPS.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">EMAIL</label>
                <input type="email" value={step1.email} onChange={upd1('email')} placeholder="Email address"
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </div>
            </div>

            {/* Row 3 - Address */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">STREET ADDRESS *</label>
                <input type="text" value={step1.streetAddress} onChange={upd1('streetAddress')} placeholder="Street address"
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </div>
              {[
                { label:'CITY *',    key:'city',    ph:'City'     },
                { label:'STATE *',   key:'state',   ph:'State'    },
                { label:'COUNTRY *', key:'country', ph:'Country'  },
                { label:'ZIP CODE *',key:'zipCode', ph:'Zip'      },
              ].map(({ label, key, ph }) => (
                <div key={key}>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">{label}</label>
                  <input type="text" value={step1[key]} onChange={upd1(key)} placeholder={ph}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </div>
              ))}
            </div>

            {/* Row 4 */}
            <div className="grid grid-cols-2 gap-4 mb-5">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">ASSIGNED DOCTOR *</label>
                <select value={step1.assignedDoctor} onChange={upd1('assignedDoctor')}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer">
                  <option value="">Select doctor</option>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">MEDICAL NOTES</label>
                <textarea rows={1} value={step1.medicalNotes} onChange={upd1('medicalNotes')} placeholder="Medical notes..." maxLength={1000}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
              </div>
            </div>

            {/* Medical History */}
            <div className="border-t border-gray-100 dark:border-gray-700 pt-4">
              <h3 className="text-sm font-bold text-gray-700 dark:text-white mb-3">Medical History</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                {[
                  { label:'DRUG ALLERGIES', field:'drugAllergies', input:drugInput, setInput:setDrugInput, ph:'e.g., Penicillin' },
                  { label:'GENERAL ALLERGIES', field:'generalAllergies', input:allergyInput, setInput:setAllergyInput, ph:'e.g., Peanuts' },
                  { label:'CURRENT MEDICATION', field:'currentMedication', input:medInput, setInput:setMedInput, ph:'e.g., Lisinopril 10mg' },
                ].map(({ label, field, input, setInput, ph }) => (
                  <div key={field}>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">{label}</label>
                    <div className="flex gap-1 mb-1">
                      <input value={input} onChange={e=>setInput(e.target.value)} placeholder={ph}
                        onKeyDown={e => e.key==='Enter' && (e.preventDefault(), addTag(field, input, setInput))}
                        className="flex-1 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                      <button type="button" onClick={() => addTag(field, input, setInput)}
                        className="w-8 h-8 mt-0.5 bg-gray-100 dark:bg-gray-600 rounded-lg flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-500 transition-colors">
                        <Plus className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {step1[field].map((t, i) => (
                        <span key={i} className="flex items-center gap-1 text-xs bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 px-2 py-0.5 rounded-full">
                          {t}
                          <button onClick={() => removeTag(field, i)} className="hover:text-red-500 ml-0.5">×</button>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">PAST MEDICAL HISTORY</label>
                <textarea rows={3} value={step1.pastMedicalHistory} onChange={upd1('pastMedicalHistory')}
                  placeholder="e.g., Hypertension, diabetes mellitus type 2" maxLength={1000}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
                <p className="text-xs text-gray-400 text-right mt-0.5">{step1.pastMedicalHistory.length}/1000</p>
              </div>
            </div>

            <div className="flex justify-end mt-5">
              <button onClick={() => validateStep1() && setStep(2)}
                className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-8 py-2.5 rounded-lg text-sm transition-colors">
                Continue
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: Insurance ── */}
        {step === 2 && (
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6">
            <div className="flex items-start gap-3 mb-5">
              <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center flex-shrink-0">
                <Shield className="w-4 h-4 text-teal-600" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-800 dark:text-white">Insurance Details (Optional)</h2>
                <p className="text-xs text-teal-600 mt-0.5">Enter insurance policy information for Form A reimbursement claims.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              {[
                { label:'POLICY NUMBER',         key:'policyNumber',      ph:'Enter policy number'     },
                { label:'SI/CERTIFICATE NUMBER', key:'certificateNumber', ph:'Enter certificate number' },
                { label:'COMPANY/TPA NUMBER',    key:'companyTPA',        ph:'Enter company/TPA number' },
                { label:'ABHA NUMBER',           key:'abhaNumber',        ph:'Enter ABHA number'       },
              ].map(({ label, key, ph }) => (
                <div key={key}>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">{label}</label>
                  <input type="text" value={step2[key]} onChange={upd2(key)} placeholder={ph}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">INSURANCE START DATE</label>
                <input type="date" value={step2.insuranceStartDate} onChange={upd2('insuranceStartDate')}
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide mb-1">SUM INSURED (RS)</label>
                <input type="number" value={step2.sumInsured} onChange={upd2('sumInsured')} placeholder="Enter sum insured amount"
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </div>
            </div>

            <div className="flex items-center justify-between mt-6">
              <button onClick={() => setStep(1)}
                className="border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold px-6 py-2.5 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                Back
              </button>
              <div className="flex gap-3">
                <button onClick={() => setStep(3)}
                  className="border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold px-6 py-2.5 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Skip
                </button>
                <button onClick={() => setStep(3)}
                  className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-8 py-2.5 rounded-lg text-sm transition-colors">
                  Continue
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 3: Photo + Review ── */}
        {step === 3 && (
          <div className="space-y-4">
            {/* Photo */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Camera className="w-4 h-4 text-teal-500" />
                <div>
                  <h3 className="text-sm font-bold text-gray-800 dark:text-white">Patient Photo</h3>
                  <p className="text-xs text-gray-400">Capture or upload patient photo</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowWebcam(true)} className="flex-1 flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors">
                  <Camera className="w-4 h-4" /> Use Webcam
                </button>
                <button onClick={() => fileRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-2 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold py-2.5 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <Upload className="w-4 h-4" /> Upload File
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              </div>
              {photo && (
                <div className="mt-3 flex justify-center">
                  <img src={photo} alt="Patient" className="w-24 h-24 object-cover rounded-xl border border-gray-200" />
                </div>
              )}
              <p className="text-xs text-gray-400 text-center mt-2">Upload images up to 5MB<br/>Supported formats: JPEG, PNG, WebP</p>
            </div>

            {/* Summary */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <div>
                  <h3 className="text-sm font-bold text-gray-800 dark:text-white">Registration Summary</h3>
                  <p className="text-xs text-gray-400">Review patient information before completing registration</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                {[
                  ['Full Name',  `${step1.firstName} ${step1.lastName}`],
                  ['Address',    `${step1.streetAddress}, ${step1.city}, ${step1.state} ${step1.zipCode}`],
                  ['Phone',      step1.phone],
                  ['Blood Group',step1.bloodGroup || '—'],
                  ['Email',      step1.email || '—'],
                  ['Photo',      photo ? 'Provided' : 'Not provided'],
                  ['Date of Birth', step1.dateOfBirth ? new Date(step1.dateOfBirth+'T00:00:00').toLocaleDateString('en-IN',{month:'long',day:'numeric',year:'numeric'}) : '—'],
                  ['',           ''],
                  ['Gender',     step1.gender || '—'],
                ].map(([l, v], i) => l ? (
                  <div key={i} className="flex items-baseline gap-2">
                    <span className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0 w-28">{l}:</span>
                    <span className="text-xs font-semibold text-gray-800 dark:text-white">{v}</span>
                  </div>
                ) : <div key={i} />)}
              </div>
              <div className="flex items-center justify-between mt-6">
                <button onClick={() => setStep(2)}
                  className="border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold px-6 py-2.5 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Back to Edit
                </button>
                <div className="flex gap-3">
                  <button onClick={resetForm}
                    className="bg-red-500 hover:bg-red-600 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors">
                    Cancel Registration
                  </button>
                  <button onClick={handleComplete} disabled={saving}
                    className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-5 py-2.5 rounded-lg text-sm flex items-center gap-2 disabled:opacity-60 transition-colors">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    Complete Registration
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>

    {showWebcam && (
      <WebcamCaptureModal
        onClose={() => setShowWebcam(false)}
        onCapture={(base64) => { setShowWebcam(false); setPhoto(base64); }}
      />
    )}
    </>
  );
}
