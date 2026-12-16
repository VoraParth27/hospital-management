// client/src/pages/doctor/DoctorPrescription.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Search, ChevronDown, ChevronRight, Loader2, Printer } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const LAB_TESTS = [
  { category: '25-DIHYDROXY VITAMIN D', tests: ['25-OH Vitamin D Total'], count: 1 },
  { category: 'ALLERGY',                tests: ['Allergy Panel Basic','Allergy Panel Extended'], count: 2 },
  { category: 'ANDROLOGY',              tests: ['Semen Analysis','Sperm Morphology'], count: 2 },
  { category: 'AVL',                    tests: ['AVL Panel A','AVL Panel B','AVL Panel C','AVL Panel D'], count: 4 },
  { category: 'BIOCHEMISTRY',           tests: Array.from({length:30},(_,i)=>`Biochemistry Test ${i+1}`), count: 30 },
  { category: 'BODY FLUID ANALYSIS',    tests: Array.from({length:5}, (_,i)=>`Body Fluid Test ${i+1}`), count: 5 },
  { category: 'CARDIOLOGY',             tests: ['ECG','Echo','Stress Test','Holter Monitor'], count: 4 },
  { category: 'HAEMATOLOGY',            tests: ['CBC','Blood Smear','ESR','Clotting Time'], count: 4 },
  { category: 'IMMUNOLOGY',             tests: ['ANA','ANCA','Complement C3','Complement C4'], count: 4 },
  { category: 'MICROBIOLOGY',           tests: ['Culture & Sensitivity','Gram Stain','AFB Smear'], count: 3 },
  { category: 'SEROLOGY',               tests: ['HIV','HBsAg','HCV','VDRL','Widal Test'], count: 5 },
  { category: 'URINE ANALYSIS',         tests: ['Routine Urine','Urine Culture','24hr Protein'], count: 3 },
];

const MODALITIES = ['X-Ray','CT Scan','MRI','Ultrasound','PET Scan','Mammography','DEXA Scan','Fluoroscopy'];

const emptyMed = () => ({
  id:           Date.now(),
  medicine:     '',
  dose:         '',
  frequency:    { morning:false, noon:false, evening:false, night:false },
  freqText:     '',
  route:        '',
  duration:     5,
  instructions: '',
});

const emptyImaging = () => ({
  id:                Date.now(),
  modality:          '',
  test:              '',
  specialInstructions:'',
});

export default function DoctorPrescription({ currentPatient }) {
  const [language,        setLanguage]        = useState('English');
  const [patientType,     setPatientType]     = useState('Adult');
  const [appointmentType, setAppointmentType] = useState('New Appointment');
  const [diagnosis,       setDiagnosis]       = useState('');
  const [medications,     setMedications]     = useState([emptyMed()]);
  const [imagingTests,    setImagingTests]    = useState([emptyImaging()]);
  const [foodAdvice,      setFoodAdvice]      = useState('');
  const [slogan,          setSlogan]          = useState('');
  const [sloganInput,     setSloganInput]     = useState('');
  const [labSearch,       setLabSearch]       = useState('');
  const [expandedCats,    setExpandedCats]    = useState({});
  const [selectedTests,   setSelectedTests]   = useState({});
  const [medicines,       setMedicines]       = useState([]);
  const [saving,          setSaving]          = useState(false);

  useEffect(() => {
    api.get('/admin/medicines').then(({ data }) => setMedicines(data.medicines || [])).catch(() => {});
  }, []);

  // ── Lab test helpers ─────────────────────────────────────────────────────
  const toggleCategory = (cat) => setExpandedCats(e => ({ ...e, [cat]: !e[cat] }));

  const toggleTest = (cat, test) => {
    setSelectedTests(s => {
      const catTests = s[cat] || [];
      return catTests.includes(test)
        ? { ...s, [cat]: catTests.filter(t => t !== test) }
        : { ...s, [cat]: [...catTests, test] };
    });
  };

  const selectAllInCategory = (cat, tests) => setSelectedTests(s => ({ ...s, [cat]: [...tests] }));
  const clearCategory       = (cat)         => setSelectedTests(s => ({ ...s, [cat]: [] }));

  const totalSelected = Object.values(selectedTests).reduce((sum, arr) => sum + arr.length, 0);

  const filteredLabs = LAB_TESTS.filter(l =>
    !labSearch || l.category.toLowerCase().includes(labSearch.toLowerCase()) ||
    l.tests.some(t => t.toLowerCase().includes(labSearch.toLowerCase()))
  );

  // ── Medication helpers ───────────────────────────────────────────────────
  const addMed    = () => setMedications(m => [...m, emptyMed()]);
  const removeMed = (id) => setMedications(m => m.filter(x => x.id !== id));
  const updateMed = (id, key, val) => setMedications(m => m.map(x => x.id === id ? { ...x, [key]: val } : x));
  const toggleFreq= (id, slot) => setMedications(m => m.map(x =>
    x.id === id ? { ...x, frequency: { ...x.frequency, [slot]: !x.frequency[slot] } } : x
  ));

  // ── Imaging helpers ──────────────────────────────────────────────────────
  const addImaging    = () => setImagingTests(i => [...i, emptyImaging()]);
  const removeImaging = (id) => setImagingTests(i => i.filter(x => x.id !== id));
  const updateImaging = (id, key, val) => setImagingTests(i => i.map(x => x.id === id ? { ...x, [key]: val } : x));

  // ── Save ─────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!currentPatient?._id) { toast.error('No patient selected'); return; }
    setSaving(true);
    try {
      await api.post('/doctors/prescription', {
        patientId:      currentPatient._id,
        language, patientType, appointmentType,
        diagnosis, medications, imagingTests,
        labTests: selectedTests, foodAdvice, slogan,
      });
      toast.success('Prescription saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
    setSaving(false);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] overflow-y-auto bg-gray-50">

      {/* Header card */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <h2 className="text-sm font-bold text-gray-800 mb-3">New Prescription</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label:'LANGUAGE',         val:language,        setVal:setLanguage,        opts:['English','Hindi','Gujarati','Marathi','Tamil','Telugu'] },
            { label:'PATIENT TYPE',     val:patientType,     setVal:setPatientType,     opts:['Adult','Child','Infant','Elderly'] },
            { label:'APPOINTMENT TYPE', val:appointmentType, setVal:setAppointmentType, opts:['New Appointment','Follow Up','Emergency','Routine Check'] },
          ].map(({ label, val, setVal, opts }) => (
            <div key={label}>
              <label className="block text-xs font-bold text-gray-500 tracking-wider mb-1">{label}</label>
              <select value={val} onChange={e => setVal(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer bg-white">
                {opts.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-2 gap-0 min-h-0">

        {/* ── LEFT column ── */}
        <div className="border-r border-gray-200 overflow-y-auto">

          {/* Diagnosis */}
          <div className="bg-white border-b border-gray-200">
            <div className="bg-teal-600 text-white px-4 py-2">
              <span className="text-xs font-bold tracking-wide">Diagnosis</span>
            </div>
            <div className="px-4 py-3">
              <label className="block text-xs font-bold text-gray-500 tracking-wider mb-1.5">KNOWN CASE DISEASE</label>
              <input
                value={diagnosis}
                onChange={e => setDiagnosis(e.target.value)}
                placeholder="TYPE AT LEAST 3 CHARACTERS TO SEARCH DISEASES..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-400 placeholder-gray-300 uppercase tracking-wide"
              />
            </div>
          </div>

          {/* Laboratory Tests */}
          <div className="bg-white border-b border-gray-200">
            <div className="bg-teal-600 text-white px-4 py-2 flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide">Laboratory Tests</span>
              {totalSelected > 0 && (
                <span className="bg-white text-teal-600 text-xs font-bold px-2 py-0.5 rounded-full">
                  {totalSelected} selected
                </span>
              )}
            </div>
            <div className="px-4 py-2">
              {/* Search */}
              <div className="relative mb-2">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-teal-500" />
                <input
                  value={labSearch}
                  onChange={e => setLabSearch(e.target.value)}
                  placeholder="SEARCH TESTS BY NAME OR CODE"
                  className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-400 placeholder-gray-300 uppercase tracking-wide"
                />
              </div>

              {/* Test categories */}
              <div className="space-y-1 max-h-52 overflow-y-auto">
                {filteredLabs.map(({ category, tests, count }) => {
                  const catSelected = (selectedTests[category] || []).length;
                  const isOpen      = expandedCats[category];
                  return (
                    <div key={category} className="border border-gray-100 rounded-lg overflow-hidden">
                      <div
                        className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-gray-50"
                        onClick={() => toggleCategory(category)}
                      >
                        <div className="flex items-center gap-2">
                          {isOpen ? <ChevronDown className="w-3 h-3 text-gray-400" /> : <ChevronRight className="w-3 h-3 text-gray-400" />}
                          <span className="text-xs font-semibold text-gray-700">{category}</span>
                          <span className="text-xs text-gray-400">{catSelected}/{count}</span>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={e => { e.stopPropagation(); selectAllInCategory(category, tests); }}
                            className="text-xs text-teal-600 hover:bg-teal-50 px-2 py-0.5 rounded font-semibold"
                          >All</button>
                          <button
                            onClick={e => { e.stopPropagation(); clearCategory(category); }}
                            className="text-xs text-gray-500 hover:bg-gray-100 px-2 py-0.5 rounded font-semibold"
                          >Clear</button>
                        </div>
                      </div>

                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
                            className="overflow-hidden border-t border-gray-100"
                          >
                            <div className="px-3 py-2 space-y-1 bg-gray-50">
                              {tests.map(test => (
                                <label key={test} className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={(selectedTests[category] || []).includes(test)}
                                    onChange={() => toggleTest(category, test)}
                                    className="w-3.5 h-3.5 accent-teal-600"
                                  />
                                  <span className="text-xs text-gray-600">{test}</span>
                                </label>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Imaging Tests */}
          <div className="bg-white">
            <div className="bg-teal-600 text-white px-4 py-2 flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide">Imaging Tests</span>
              <button onClick={addImaging}
                className="flex items-center gap-1 text-xs bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded-full transition-colors">
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>
            <div className="px-4 py-3 space-y-3">
              {imagingTests.map((img, i) => (
                <div key={img.id} className="border border-gray-100 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-gray-600">IMAGING {i + 1}</span>
                    {imagingTests.length > 1 && (
                      <button onClick={() => removeImaging(img.id)}
                        className="text-xs text-red-400 hover:text-red-600">Remove</button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3 mb-2">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 tracking-wider mb-1">MODALITY</label>
                      <select value={img.modality} onChange={e => updateImaging(img.id,'modality',e.target.value)}
                        className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400 cursor-pointer">
                        <option value="">SELECT MODALITY</option>
                        {MODALITIES.map(m => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 tracking-wider mb-1">TEST</label>
                      <select value={img.test} onChange={e => updateImaging(img.id,'test',e.target.value)}
                        className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400 cursor-pointer">
                        <option value="">SELECT TEST</option>
                        {['Chest','Abdomen','Brain','Spine','Pelvis','Knee','Shoulder','Hip'].map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 tracking-wider mb-1">SPECIAL INSTRUCTIONS</label>
                    <textarea rows={1} value={img.specialInstructions}
                      onChange={e => updateImaging(img.id,'specialInstructions',e.target.value)}
                      placeholder="ADD ANY SPECIAL INSTRUCTIONS..."
                      className="w-full border border-gray-100 rounded px-2 py-1 text-xs resize-none focus:outline-none focus:ring-1 focus:ring-teal-300 placeholder-gray-300 uppercase tracking-wide"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT column ── */}
        <div className="overflow-y-auto">

          {/* Medications */}
          <div className="bg-white border-b border-gray-200">
            <div className="bg-teal-600 text-white px-4 py-2 flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide">Medications</span>
              <button onClick={addMed}
                className="flex items-center gap-1 text-xs bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded-full transition-colors">
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>
            <div className="px-4 py-3 space-y-4">
              {medications.map((med, i) => (
                <div key={med.id} className="border border-gray-100 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-gray-600 tracking-wider">MEDICATION {i + 1}</span>
                    {medications.length > 1 && (
                      <button onClick={() => removeMed(med.id)}
                        className="text-xs text-red-500 hover:text-red-700 font-semibold">Remove</button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-2">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 tracking-wider mb-1">MEDICINE *</label>
                      <select value={med.medicine} onChange={e => updateMed(med.id,'medicine',e.target.value)}
                        className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400 cursor-pointer">
                        <option value="">SELECT MEDICINE</option>
                        {medicines.map(m => <option key={m._id} value={m.name}>{m.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 tracking-wider mb-1">DOSE</label>
                      <input value={med.dose} onChange={e => updateMed(med.id,'dose',e.target.value)}
                        placeholder="E.G., 500MG"
                        className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400 placeholder-gray-300 uppercase" />
                    </div>
                  </div>

                  {/* Frequency */}
                  <div className="mb-2">
                    <label className="block text-xs font-bold text-gray-500 tracking-wider mb-1">
                      FREQUENCY:
                      {['morning','noon','evening','night'].map(slot => (
                        <label key={slot} className="ml-3 inline-flex items-center gap-1 font-normal normal-case cursor-pointer">
                          <input type="checkbox" checked={med.frequency[slot]}
                            onChange={() => toggleFreq(med.id, slot)}
                            className="w-3 h-3 accent-teal-600" />
                          <span className="text-xs text-gray-600 capitalize">{slot}</span>
                        </label>
                      ))}
                    </label>
                    <input value={med.freqText} onChange={e => updateMed(med.id,'freqText',e.target.value)}
                      placeholder="E.G., MORNING, NOON, NIGHT"
                      className="w-full border-b border-gray-100 py-1 text-xs focus:outline-none focus:border-teal-400 placeholder-gray-300 uppercase tracking-wide" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 tracking-wider mb-1">ROUTE</label>
                      <input value={med.route} onChange={e => updateMed(med.id,'route',e.target.value)}
                        placeholder="E.G., ORAL"
                        className="w-full border-b border-gray-100 py-1 text-xs focus:outline-none focus:border-teal-400 placeholder-gray-300 uppercase" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 tracking-wider mb-1">DURATION (DAYS)</label>
                      <input type="number" value={med.duration} onChange={e => updateMed(med.id,'duration',e.target.value)}
                        min={1}
                        className="w-full border-b border-gray-100 py-1 text-xs focus:outline-none focus:border-teal-400" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 tracking-wider mb-1">INSTRUCTIONS</label>
                      <input value={med.instructions} onChange={e => updateMed(med.id,'instructions',e.target.value)}
                        placeholder="E.G., TAKE AFTER MEALS"
                        className="w-full border-b border-gray-100 py-1 text-xs focus:outline-none focus:border-teal-400 placeholder-gray-300 uppercase" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Food Advice */}
          <div className="bg-white border-b border-gray-200">
            <div className="bg-teal-600 text-white px-4 py-2">
              <span className="text-xs font-bold tracking-wide">Food Advice</span>
            </div>
            <div className="px-4 py-3">
              <textarea
                rows={3}
                value={foodAdvice}
                onChange={e => setFoodAdvice(e.target.value)}
                placeholder="Enter dietary recommendations and food advice for the patient..."
                className="w-full text-xs text-gray-700 placeholder-gray-300 resize-none focus:outline-none border border-gray-100 rounded-lg p-2"
              />
            </div>
          </div>

          {/* Slogan */}
          <div className="bg-white border-b border-gray-200">
            <div className="bg-teal-600 text-white px-4 py-2">
              <span className="text-xs font-bold tracking-wide">Slogan</span>
            </div>
            <div className="px-4 py-3">
              <input
                value={sloganInput}
                onChange={e => setSloganInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { setSlogan(sloganInput); } }}
                onBlur={() => setSlogan(sloganInput)}
                placeholder="TYPE TO SELECT, CREATE, OR EDIT SLOGAN"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-400 placeholder-gray-300 uppercase tracking-wide"
              />
              <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-1">
                <span className="w-3 h-3 rounded-full border border-gray-300 flex items-center justify-center text-xs">ℹ</span>
                Press Enter or click outside to save
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="bg-white px-4 py-3 flex justify-end gap-2 sticky bottom-0 border-t border-gray-100">
            <button onClick={handlePrint}
              className="flex items-center gap-1.5 text-xs border border-gray-300 text-gray-600 hover:bg-gray-50 px-4 py-2 rounded-lg transition-colors">
              <Printer className="w-3.5 h-3.5" /> Print Preview
            </button>
            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-5 py-2 rounded-lg transition-colors disabled:opacity-60">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {saving ? 'Saving...' : 'Save Prescription'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
