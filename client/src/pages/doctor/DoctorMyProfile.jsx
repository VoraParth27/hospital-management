// client/src/pages/doctor/DoctorMyProfile.jsx
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  User, Briefcase, Shield, Save, Loader2,
  Phone, Mail, MapPin, AlertCircle,
} from 'lucide-react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const TABS = [
  { id: 'personal',     label: 'Personal Information', icon: User       },
  { id: 'professional', label: 'Professional Details',  icon: Briefcase  },
  { id: 'security',     label: 'Security',              icon: Shield     },
];

const RELATIONSHIPS = ['Parent','Spouse','Sibling','Child','Friend','Other'];
const GENDERS       = ['Male','Female','Other','Prefer not to say'];
const SPECIALTIES   = ['Cardiology','Neurology','Orthopedics','Pediatrics','Dermatology','Gynecology','General Medicine','ENT','Ophthalmology','Psychiatry','Radiology','Anesthesiology'];

export default function DoctorMyProfile() {
  const { user } = useAuth();
  const [tab,    setTab]    = useState('personal');
  const [saving, setSaving] = useState(false);
  const [doctor, setDoctor] = useState(null);
  const [loading,setLoading]= useState(true);

  const [personalForm, setPersonalForm] = useState({
    firstName:'', lastName:'', displayName:'', mobileNumber:'',
    dateOfBirth:'', age:'', gender:'', emailAddress:'',
    streetAddress:'', city:'', state:'', country:'India', postalCode:'',
    emergencyContactName:'', emergencyPhone:'', emergencyRelationship:'',
  });

  const [professionalForm, setProfessionalForm] = useState({
    specialty:'', experience:'', qualification:'', department:'',
    registrationNo:'', bio:'', consultationFee:'', languages:'',
    workingHours:'', clinicName:'', clinicAddress:'',
  });

  const [securityForm, setSecurityForm] = useState({
    currentPassword:'', newPassword:'', confirmPassword:'',
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/doctors/profile');
      if (data.success) {
        const d = data.doctor;
        setDoctor(d);
        setPersonalForm(prev => ({
          ...prev,
          displayName:  d.name  || user?.name || '',
          mobileNumber: d.phone || user?.phone || '',
          emailAddress: d.email || user?.email || '',
          specialty:    d.specialty || '',
          gender:       d.gender    || '',
        }));
        setProfessionalForm(prev => ({
          ...prev,
          specialty:       d.specialty   || '',
          experience:      d.experience  || '',
          qualification:   d.qualifications?.join(', ') || '',
          department:      d.department  || '',
          consultationFee: d.fees        || '',
          bio:             d.bio         || '',
          languages:       d.languages?.join(', ') || '',
        }));
      } else {
        setPersonalForm(prev => ({
          ...prev,
          displayName:  user?.name  || '',
          emailAddress: user?.email || '',
          mobileNumber: user?.phone || '',
        }));
      }
    } catch {
      // Use auth user data as fallback
      setPersonalForm(prev => ({
        ...prev,
        displayName:  user?.name  || '',
        emailAddress: user?.email || '',
        mobileNumber: user?.phone || '',
      }));
    }
    setLoading(false);
  };

  const handleSavePersonal = async () => {
    setSaving(true);
    try {
      await api.put('/doctors/profile', {
        name:  `${personalForm.firstName} ${personalForm.lastName}`.trim() || personalForm.displayName,
        phone: personalForm.mobileNumber,
        gender: personalForm.gender,
        dateOfBirth: personalForm.dateOfBirth,
        address: personalForm.streetAddress,
        city:    personalForm.city,
        state:   personalForm.state,
        country: personalForm.country,
      });
      toast.success('Personal information saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
    setSaving(false);
  };

  const handleSaveProfessional = async () => {
    setSaving(true);
    try {
      await api.put('/doctors/profile', {
        specialty:      professionalForm.specialty,
        experience:     Number(professionalForm.experience),
        fees:           Number(professionalForm.consultationFee),
        bio:            professionalForm.bio,
        department:     professionalForm.department,
        qualifications: professionalForm.qualification.split(',').map(q => q.trim()).filter(Boolean),
        languages:      professionalForm.languages.split(',').map(l => l.trim()).filter(Boolean),
      });
      toast.success('Professional details saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
    setSaving(false);
  };

  const handleChangePassword = async () => {
    if (!securityForm.currentPassword || !securityForm.newPassword) {
      toast.error('Fill all password fields'); return;
    }
    if (securityForm.newPassword !== securityForm.confirmPassword) {
      toast.error('Passwords do not match'); return;
    }
    setSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: securityForm.currentPassword,
        newPassword:     securityForm.newPassword,
      });
      toast.success('Password changed successfully!');
      setSecurityForm({ currentPassword:'', newPassword:'', confirmPassword:'' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed');
    }
    setSaving(false);
  };

  const Field = ({ label, name, type='text', value, onChange, placeholder, options, readOnly }) => (
    <div>
      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">{label}</label>
      {options ? (
        <select value={value} onChange={e => onChange(e.target.value)}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer bg-white">
          <option value="">Select {label}</option>
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input type={type} value={value} readOnly={readOnly}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 ${readOnly ? 'bg-gray-50 text-gray-500' : ''}`} />
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="p-4">
      {/* Doctor Header Banner */}
      <div className="bg-teal-600 text-white px-5 py-3 rounded-xl mb-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white font-bold">
          {(user?.name || 'D')[0].toUpperCase()}
        </div>
        <span className="text-base font-bold">{user?.name || doctor?.name || 'Doctor'}</span>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200 mb-4 bg-white rounded-t-xl overflow-hidden">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold transition-all ${
              tab === id
                ? 'border-b-2 border-teal-600 text-teal-600 bg-teal-50'
                : 'text-gray-500 hover:bg-gray-50'
            }`}>
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* ── Personal Information ── */}
      {tab === 'personal' && (
        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className="space-y-4">

          {/* Basic Information */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="bg-teal-600 text-white px-4 py-2 text-xs font-bold tracking-wide">Basic Information</div>
            <div className="p-4 grid grid-cols-2 gap-4">
              <Field label="First Name"    value={personalForm.firstName}    onChange={v => setPersonalForm(f=>({...f,firstName:v}))}    placeholder="Enter first name" />
              <Field label="Last Name"     value={personalForm.lastName}     onChange={v => setPersonalForm(f=>({...f,lastName:v}))}     placeholder="Enter last name" />
              <Field label="Display Name"  value={personalForm.displayName}  onChange={v => setPersonalForm(f=>({...f,displayName:v}))}  placeholder="Dr. Neuro" />
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-3 h-3 text-gray-400" />
                </div>
                <Field label="Mobile Number" value={personalForm.mobileNumber} onChange={v => setPersonalForm(f=>({...f,mobileNumber:v}))} placeholder="Mobile number" />
              </div>
              <Field label="Date of Birth" value={personalForm.dateOfBirth}  onChange={v => setPersonalForm(f=>({...f,dateOfBirth:v}))}  type="date" />
              <Field label="Age"           value={personalForm.age}          onChange={v => setPersonalForm(f=>({...f,age:v}))}          placeholder="Not specified" readOnly />
              <Field label="Gender"        value={personalForm.gender}       onChange={v => setPersonalForm(f=>({...f,gender:v}))}       options={GENDERS} />
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center flex-shrink-0">
                  <Mail className="w-3 h-3 text-gray-400" />
                </div>
                <Field label="Email Address" value={personalForm.emailAddress} onChange={v => setPersonalForm(f=>({...f,emailAddress:v}))} type="email" readOnly />
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="bg-teal-600 text-white px-4 py-2 text-xs font-bold tracking-wide">Address Information</div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Street Address</label>
                <textarea rows={2} value={personalForm.streetAddress}
                  onChange={e => setPersonalForm(f=>({...f,streetAddress:e.target.value}))}
                  placeholder="Enter your full address"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="City"        value={personalForm.city}       onChange={v=>setPersonalForm(f=>({...f,city:v}))}       placeholder="City" />
                <Field label="State"       value={personalForm.state}      onChange={v=>setPersonalForm(f=>({...f,state:v}))}      placeholder="State" />
                <Field label="Country"     value={personalForm.country}    onChange={v=>setPersonalForm(f=>({...f,country:v}))}    placeholder="India" />
                <Field label="Postal Code" value={personalForm.postalCode} onChange={v=>setPersonalForm(f=>({...f,postalCode:v}))} placeholder="Postal code" />
              </div>
            </div>
          </div>

          {/* Emergency Contact */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="bg-red-500 text-white px-4 py-2 text-xs font-bold tracking-wide">Emergency Contact</div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Contact Name"  value={personalForm.emergencyContactName} onChange={v=>setPersonalForm(f=>({...f,emergencyContactName:v}))} placeholder="Emergency contact name" />
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-3 h-3 text-gray-400" />
                </div>
                <Field label="Phone Number" value={personalForm.emergencyPhone} onChange={v=>setPersonalForm(f=>({...f,emergencyPhone:v}))} placeholder="Phone number" />
              </div>
              <Field label="Relationship" value={personalForm.emergencyRelationship} onChange={v=>setPersonalForm(f=>({...f,emergencyRelationship:v}))} options={RELATIONSHIPS} />
            </div>
          </div>

          <div className="flex justify-end">
            <button onClick={handleSavePersonal} disabled={saving}
              className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors disabled:opacity-60">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </div>
        </motion.div>
      )}

      {/* ── Professional Details ── */}
      {tab === 'professional' && (
        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="bg-teal-600 text-white px-4 py-2 text-xs font-bold tracking-wide">Professional Details</div>
            <div className="p-4 grid grid-cols-2 gap-4">
              <Field label="Specialty"        value={professionalForm.specialty}       onChange={v=>setProfessionalForm(f=>({...f,specialty:v}))}       options={SPECIALTIES} />
              <Field label="Experience (yrs)" value={professionalForm.experience}      onChange={v=>setProfessionalForm(f=>({...f,experience:v}))}      type="number" placeholder="Years of experience" />
              <Field label="Department"       value={professionalForm.department}      onChange={v=>setProfessionalForm(f=>({...f,department:v}))}      placeholder="e.g., Neurology" />
              <Field label="Registration No." value={professionalForm.registrationNo}  onChange={v=>setProfessionalForm(f=>({...f,registrationNo:v}))}  placeholder="Medical registration number" />
              <Field label="Consultation Fee" value={professionalForm.consultationFee} onChange={v=>setProfessionalForm(f=>({...f,consultationFee:v}))} type="number" placeholder="Fee in INR" />
              <Field label="Languages"        value={professionalForm.languages}       onChange={v=>setProfessionalForm(f=>({...f,languages:v}))}       placeholder="e.g., English, Hindi" />
              <Field label="Qualifications"   value={professionalForm.qualification}   onChange={v=>setProfessionalForm(f=>({...f,qualification:v}))}   placeholder="e.g., MBBS, MD" />
            </div>
            <div className="px-4 pb-4">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Bio</label>
              <textarea rows={3} value={professionalForm.bio}
                onChange={e => setProfessionalForm(f=>({...f,bio:e.target.value}))}
                placeholder="Brief professional bio..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
            </div>
          </div>
          <div className="flex justify-end">
            <button onClick={handleSaveProfessional} disabled={saving}
              className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors disabled:opacity-60">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </div>
        </motion.div>
      )}

      {/* ── Security ── */}
      {tab === 'security' && (
        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="bg-teal-600 text-white px-4 py-2 text-xs font-bold tracking-wide">Change Password</div>
            <div className="p-4 space-y-3 max-w-md">
              {[
                { label:'Current Password', key:'currentPassword' },
                { label:'New Password',     key:'newPassword'     },
                { label:'Confirm Password', key:'confirmPassword' },
              ].map(({ label, key }) => (
                <div key={key}>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
                  <input type="password" value={securityForm[key]}
                    onChange={e => setSecurityForm(f => ({ ...f, [key]: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                    placeholder="••••••••" />
                </div>
              ))}

              {securityForm.newPassword && securityForm.confirmPassword &&
               securityForm.newPassword !== securityForm.confirmPassword && (
                <div className="flex items-center gap-1.5 text-xs text-red-500">
                  <AlertCircle className="w-3.5 h-3.5" /> Passwords do not match
                </div>
              )}

              <button onClick={handleChangePassword} disabled={saving}
                className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60 mt-2">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <Shield className="w-4 h-4" /> Update Password
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
