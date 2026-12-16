// client/src/pages/doctor/DoctorReference.jsx — FIXED WITH DATABASE
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserPlus, Download, Printer, Trash2, Loader2, RefreshCw, FileText, Search } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
function getToken() {
  return localStorage.getItem('krushnam_token') || localStorage.getItem('token') || localStorage.getItem('authToken') || '';
}
const http = axios.create({ baseURL: BASE });
http.interceptors.request.use(cfg => {
  const t = getToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

export default function DoctorReference({ currentPatient }) {
  const [refs,     setRefs]     = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [form, setForm] = useState({ specialty: '', doctorName: '', notes: '' });

  useEffect(() => { fetchRefs(); }, []); // eslint-disable-line
  useEffect(() => { if (currentPatient?._id) fetchRefs(); }, [currentPatient]); // eslint-disable-line

  const fetchRefs = async () => {
    setLoading(true);
    try {
      const params = currentPatient?._id ? { patientId: currentPatient._id } : {};
      const { data } = await http.get('/doctors/references', { params });
      if (data.success) setRefs(data.references || []);
    } catch (err) {
      console.error('fetchRefs:', err.message);
    }
    setLoading(false);
  };

  const handleAdd = async () => {
    if (!form.specialty.trim() || !form.doctorName.trim()) {
      toast.error('Specialty and Doctor Name are required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        patientId:   currentPatient?._id || undefined,
        patientName: currentPatient?.name || '',
      };
      const { data } = await http.post('/doctors/references', payload);
      if (data.success) {
        setRefs(r => [data.reference, ...r]);
        setForm({ specialty: '', doctorName: '', notes: '' });
        toast.success('Reference added!');
      } else {
        toast.error(data.message || 'Failed to add reference');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add reference');
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    setDeleting(id);
    try {
      await http.delete(`/doctors/references/${id}`);
      setRefs(r => r.filter(x => x._id !== id));
      toast.success('Reference removed');
    } catch {
      toast.error('Delete failed');
    }
    setDeleting(null);
  };

  const handlePrint = () => {
    const content = refs.map(r =>
      `Specialty: ${r.specialty}\nDoctor: ${r.doctorName}\nPatient: ${r.patientName || 'N/A'}\nNotes: ${r.notes || 'N/A'}\nDate: ${new Date(r.createdAt).toLocaleDateString('en-IN')}`
    ).join('\n\n---\n\n');

    const html = `<!DOCTYPE html><html><head><title>Doctor References</title>
<style>body{font-family:Arial,sans-serif;padding:40px;color:#1e293b}
h1{color:#0891b2;border-bottom:2px solid #0891b2;padding-bottom:8px}
.ref{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:12px 0}
.tag{background:#ccfbf1;color:#0f766e;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:700}
p{color:#475569;font-size:13px;line-height:1.7;margin:4px 0}label{font-weight:700;color:#1e293b}
</style></head><body>
<h1>Doctor References</h1>
${currentPatient ? `<p>Patient: <b>${currentPatient.name}</b></p>` : ''}
<p>Date: ${new Date().toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' })}</p>
${refs.map(r => `<div class="ref">
  <span class="tag">${r.specialty}</span>
  <p><label>Referred To:</label> ${r.doctorName}</p>
  ${r.patientName ? `<p><label>Patient:</label> ${r.patientName}</p>` : ''}
  ${r.notes       ? `<p><label>Notes:</label> ${r.notes}</p>` : ''}
  <p><label>Date:</label> ${new Date(r.createdAt).toLocaleDateString('en-IN')}</p>
</div>`).join('')}
</body></html>`;

    const w = window.open('', '_blank', 'width=800,height=600');
    if (!w) { toast.error('Allow popups to print'); return; }
    w.document.write(html);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 600);
  };

  const handleSavePDF = () => {
    handlePrint();
    toast.success('Opening print dialog — save as PDF');
  };

  return (
    <div className="p-4 space-y-4">

      {/* ── Doctor References Header ── */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <FileText className="w-4 h-4 text-teal-600" />
              <h2 className="text-sm font-bold text-gray-800">Doctor References</h2>
            </div>
            <p className="text-xs text-gray-400">
              {currentPatient
                ? `Managing references for ${currentPatient.name}`
                : 'Select a patient to manage doctor references'}
            </p>
          </div>
          <button onClick={fetchRefs} disabled={loading}
            className="flex items-center gap-1.5 text-xs border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 text-gray-600 transition-colors">
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* ── Add New Reference Form ── */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="flex items-center gap-1.5 mb-3">
          <UserPlus className="w-3.5 h-3.5 text-teal-600" />
          <h3 className="text-sm font-bold text-gray-800">Add New Reference</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Speciality <span className="text-red-500">*</span>
            </label>
            <input
              value={form.specialty}
              onChange={e => setForm(f => ({ ...f, specialty: e.target.value }))}
              placeholder="e.g., Neurology, Cardiology"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Referred Doctor Name <span className="text-red-500">*</span>
            </label>
            <input
              value={form.doctorName}
              onChange={e => setForm(f => ({ ...f, doctorName: e.target.value }))}
              placeholder="e.g., Dr. Ramesh Iyer"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>
        </div>

        <div className="mb-3">
          <label className="block text-xs font-semibold text-gray-600 mb-1">Notes</label>
          <textarea rows={3} value={form.notes}
            onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            placeholder="Referral notes and evaluation details..."
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none"
          />
        </div>

        <div className="flex justify-end">
          <button onClick={handleAdd} disabled={saving}
            className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors disabled:opacity-60">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
            + Add Reference
          </button>
        </div>
      </div>

      {/* ── References List ── */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-gray-400">
            <Loader2 className="w-5 h-5 animate-spin text-teal-500" />
            <span className="text-sm">Loading references...</span>
          </div>
        ) : refs.length === 0 ? (
          <div className="py-16 flex flex-col items-center text-gray-300">
            <UserPlus className="w-10 h-10 mb-3" />
            <p className="text-sm font-medium text-gray-400">No references yet</p>
            <p className="text-xs text-gray-300 mt-1">
              {currentPatient ? 'Add a reference above.' : 'Select a patient to add references.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {refs.map((r, i) => (
              <motion.div key={r._id || i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-start justify-between p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-xs font-bold bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full">
                      {r.specialty}
                    </span>
                    <span className="text-sm font-semibold text-gray-800">{r.doctorName}</span>
                  </div>
                  {r.patientName && (
                    <p className="text-xs text-gray-500 mb-0.5">
                      Patient: <span className="font-medium">{r.patientName}</span>
                    </p>
                  )}
                  {r.notes && (
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{r.notes}</p>
                  )}
                  <p className="text-xs text-gray-300 mt-1">
                    {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '—'}
                  </p>
                </div>
                <button onClick={() => handleDelete(r._id)} disabled={deleting === r._id}
                  className="ml-3 p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40 flex-shrink-0">
                  {deleting === r._id
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : <Trash2 className="w-3.5 h-3.5" />
                  }
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* ── Footer Buttons ── */}
      <div className="flex justify-end gap-2">
        <button onClick={handleSavePDF}
          className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors">
          <Download className="w-3.5 h-3.5" /> Save as PDF
        </button>
        <button onClick={handlePrint}
          className="flex items-center gap-1.5 border border-gray-200 text-gray-600 text-xs font-semibold px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors">
          <Printer className="w-3.5 h-3.5" /> Print
        </button>
      </div>
    </div>
  );
}
