// client/src/components/appointment/BookAppointmentModal.jsx
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Calendar, CheckCircle, Loader2, AlertCircle, Clock } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const DEPTS = [
  { name:'Cardiology',       emoji:'🫀' },
  { name:'Neurology',        emoji:'🧠' },
  { name:'General Medicine', emoji:'🩺' },
  { name:'Pediatrics',       emoji:'👶' },
  { name:'Orthopedics',      emoji:'🦴' },
  { name:'Ophthalmology',    emoji:'👁️' },
  { name:'Dermatology',      emoji:'🔬' },
  { name:'Gynecology',       emoji:'🌸' },
];

const TIMES = [
  { value:'morning',   label:'Morning',   time:'9 AM - 12 PM' },
  { value:'afternoon', label:'Afternoon', time:'12 PM - 4 PM' },
  { value:'evening',   label:'Evening',   time:'4 PM - 7 PM'  },
];

const genRef = () => 'KRC' + Array.from({length:10},()=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[Math.floor(Math.random()*36)]).join('');

export default function BookAppointmentModal({ onClose, presetDoctor }) {
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [ref,  setRef]  = useState('');

  // Step 1
  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');
  const [mobile,    setMobile]    = useState('');
  const [email,     setEmail]     = useState('');

  // Step 2
  const [dept,     setDept]    = useState(presetDoctor?.department || '');
  const [date,     setDate]    = useState('');
  const [timeSlot, setTime]    = useState('morning');
  const [reason,   setReason]  = useState('');

  // Real slot availability — only fetched when booking a specific doctor
  const [realSlots,    setRealSlots]    = useState([]);
  const [slotsChecked, setSlotsChecked] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);

  useEffect(() => {
    if (!presetDoctor?.id || !date) { setRealSlots([]); setSlotsChecked(false); setSelectedSlot(null); return; }
    setSlotsLoading(true);
    setSelectedSlot(null);
    api.get(`/doctors/${presetDoctor.id}/slots`, { params: { date } })
      .then(({ data }) => setRealSlots(data.slots || []))
      .catch(() => setRealSlots([]))
      .finally(() => { setSlotsLoading(false); setSlotsChecked(true); });
  }, [presetDoctor?.id, date]);

  const today = new Date().toISOString().split('T')[0];

  const goNext = () => {
    if (!firstName.trim()) { toast.error('First name required'); return; }
    if (!lastName.trim())  { toast.error('Last name required');  return; }
    if (mobile.length < 10){ toast.error('Enter valid 10-digit mobile'); return; }
    setStep(2);
  };

  const submit = async () => {
    if (!dept)          { toast.error('Select a department'); return; }
    if (!date)          { toast.error('Select preferred date'); return; }
    if (usingRealSlots && !selectedSlot) { toast.error('Please select an available time slot'); return; }
    if (!reason.trim()) { toast.error('Reason for visit required'); return; }
    setBusy(true);
    const refNo = genRef();
    const preferredTime = selectedSlot ? `${selectedSlot.startTime} - ${selectedSlot.endTime}` : timeSlot;
    try {
      await api.post('/appointments/public', {
        patientName:`${firstName} ${lastName}`, phone:mobile, email,
        department:dept, date, preferredTime, reason, referenceNumber:refNo,
        doctorName: presetDoctor?.name || '',
      });
      setRef(refNo);
      setStep(3);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit your request. Please try again.');
    }
    setBusy(false);
  };

  // "Real slots" mode only applies once we've actually checked and found
  // at least one open slot for a specific doctor — otherwise we fall back
  // to the generic morning/afternoon/evening request-based flow so people
  // can still submit a booking even when nothing is pre-configured.
  const usingRealSlots = !!presetDoctor?.id && slotsChecked && realSlots.length > 0;
  const timeInfo = TIMES.find(t => t.value === timeSlot);
  const timeDisplay = selectedSlot ? `${selectedSlot.startTime} - ${selectedSlot.endTime}` : `${timeInfo?.label} (${timeInfo?.time})`;
  const dateLabel = date ? new Date(date+'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'long'}) : '';

  // Step indicator
  const Steps = () => (
    <div className="flex items-center justify-between mb-6 relative">
      <div className="absolute top-4 left-8 right-8 h-0.5 bg-gray-200 -z-0">
        <div className="h-full bg-teal-500 transition-all duration-500"
          style={{width: step===1?'0%':step===2?'50%':'100%'}} />
      </div>
      {[{n:1,l:'Your Details'},{n:2,l:'Appointment'},{n:3,l:'Confirmation'}].map(({n,l})=>(
        <div key={n} className="flex flex-col items-center z-10">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
            step>n  ? 'bg-teal-500 border-teal-500 text-white'
            :step===n ? 'bg-teal-600 border-teal-600 text-white shadow-lg shadow-teal-100'
            :'bg-white border-gray-300 text-gray-400'
          }`}>
            {step>n ? <CheckCircle className="w-4 h-4" /> : n}
          </div>
          <span className={`text-xs mt-1 font-medium ${step>=n?'text-teal-600':'text-gray-400'}`}>{l}</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <motion.div initial={{opacity:0,scale:0.95,y:20}} animate={{opacity:1,scale:1,y:0}}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[92vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-800">Book an Appointment</h2>
              <p className="text-xs text-gray-400">
                {presetDoctor?.name ? `With ${presetDoctor.name}` : 'Fill in your details to schedule your visit'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="p-5">
          <Steps />

          {/* ─── STEP 1 ─── */}
          {step === 1 && (
            <motion.div initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">First Name *</label>
                  <input value={firstName} onChange={e=>setFirstName(e.target.value)} placeholder="Enter first name"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Last Name *</label>
                  <input value={lastName} onChange={e=>setLastName(e.target.value)} placeholder="Enter last name"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Mobile Number *</label>
                <div className="flex gap-2">
                  <span className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-600 font-medium">+91</span>
                  <input type="tel" value={mobile} onChange={e=>setMobile(e.target.value.replace(/\D/g,'').slice(0,10))}
                    placeholder="Enter 10-digit mobile number"
                    className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Email Address (Optional)</label>
                <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Enter email for confirmation"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </div>
            </motion.div>
          )}

          {/* ─── STEP 2 ─── */}
          {step === 2 && (
            <motion.div initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} className="space-y-4">
              <div>
                <p className="text-sm font-semibold text-gray-700 mb-1">Select Doctor</p>
                <p className="text-xs text-gray-400 mb-2">
                  {presetDoctor?.name ? `Booking with ${presetDoctor.name} — confirm the department:` : 'Select a department:'}
                </p>
                <div className="grid grid-cols-2 xs:grid-cols-4 gap-2">
                  {DEPTS.map(d => (
                    <button key={d.name} onClick={() => setDept(d.name)}
                      className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border-2 text-center transition-all ${
                        dept===d.name ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:border-gray-300'
                      }`}>
                      <span className="text-xl leading-none">{d.emoji}</span>
                      <span className="text-xs font-medium text-gray-700 leading-tight">{d.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Preferred Date *</label>
                <input type="date" value={date} min={today} onChange={e=>setDate(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </div>
              {date && presetDoctor?.id && (
                <div>
                  {slotsLoading ? (
                    <div className="flex items-center gap-2 text-xs text-gray-400 py-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking availability for {presetDoctor.name}...
                    </div>
                  ) : realSlots.length > 0 ? (
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-2">Available Time Slots *</label>
                      <div className="grid grid-cols-2 gap-2">
                        {realSlots.map(s => (
                          <button key={s._id} onClick={() => setSelectedSlot(s)}
                            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 text-xs font-semibold transition-all ${
                              selectedSlot?._id === s._id ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                            }`}>
                            <Clock className="w-3.5 h-3.5" /> {s.startTime} - {s.endTime}
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-gray-400 mt-1.5">Slots fill up fast — pick one to confirm your booking instantly.</p>
                    </div>
                  ) : (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-yellow-700">No slots available for this date.</p>
                        <p className="text-xs text-yellow-600">Try a different date, or pick a preferred time below and we'll call you to confirm.</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {date && !presetDoctor?.id && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-yellow-700">No slots available online.</p>
                    <p className="text-xs text-yellow-600">Select a preferred time and we'll call you to confirm.</p>
                  </div>
                </div>
              )}
              {!usingRealSlots && (
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-2">Preferred Time</label>
                <div className="grid grid-cols-3 gap-2">
                  {TIMES.map(t => (
                    <button key={t.value} onClick={()=>setTime(t.value)}
                      className={`py-2 rounded-xl border-2 text-xs font-semibold transition-all ${
                        timeSlot===t.value ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Reason for Visit *</label>
                <textarea rows={3} value={reason} onChange={e=>setReason(e.target.value)}
                  placeholder="Briefly describe your symptoms or reason for consultation"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
              </div>
            </motion.div>
          )}

          {/* ─── STEP 3 ─── */}
          {step === 3 && (
            <motion.div initial={{opacity:0,scale:0.95}} animate={{opacity:1,scale:1}} className="text-center">
              <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
              <h3 className="text-base font-bold text-gray-800 mb-1">Booking Request Submitted!</h3>
              <p className="text-xs text-gray-400 mb-4">Our team will contact you shortly to confirm your appointment.</p>
              <div className="bg-teal-50 border border-teal-200 rounded-xl py-3 px-4 mb-4">
                <p className="text-xs text-gray-500 mb-1">Reference Number</p>
                <p className="text-base font-black text-teal-600 tracking-widest font-mono">{ref}</p>
              </div>
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-left">
                <p className="text-xs font-bold text-gray-700 mb-3">Booking Summary</p>
                <div className="space-y-1.5">
                  {[
                    ['Name',       `${firstName} ${lastName}`],
                    ['Mobile',     `+91 ${mobile}`],
                    ...(presetDoctor?.name ? [['Doctor', presetDoctor.name]] : []),
                    ['Department', dept],
                    ['Date',       dateLabel],
                    ['Time',       timeDisplay],
                  ].map(([l,v]) => (
                    <div key={l} className="flex justify-between text-xs">
                      <span className="text-gray-400">{l}:</span>
                      <span className="font-semibold text-gray-700">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-3">
                For immediate assistance, call{' '}
                <a href="tel:02240709812" className="text-teal-600 font-semibold">022-40709812</a>
              </p>
            </motion.div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 pb-5 gap-3">
          <button onClick={step===1?onClose:()=>setStep(s=>s-1)}
            className="px-5 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors">
            {step===1 ? 'Cancel' : 'Back'}
          </button>
          {step===1 && (
            <button onClick={goNext}
              className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold transition-colors">
              Next
            </button>
          )}
          {step===2 && (
            <button onClick={submit} disabled={busy}
              className="flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {busy ? 'Submitting...' : 'Submit Request'}
            </button>
          )}
          {step===3 && (
            <button onClick={onClose}
              className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold transition-colors">
              Done
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
