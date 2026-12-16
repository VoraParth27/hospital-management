import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Edit2, Trash2, Search, X, Loader2, Star, Ban, CheckCircle2 } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const emptyForm = {
  name: '', email: '', specialty: '', experience: '', bio: '',
  fees: '', qualifications: '', languages: '', department: '',
  availability: [], image: '',
};

export default function AdminDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [modal,   setModal]   = useState(false);
  const [editing, setEditing] = useState(null);
  const [form,    setForm]    = useState(emptyForm);
  const [saving,  setSaving]  = useState(false);

  useEffect(() => { fetchDoctors(); }, []);

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/doctors'); // no limit — this is the admin management view, it must show everyone
      setDoctors(data.doctors || []);
    } catch { toast.error('Failed to load doctors'); }
    finally { setLoading(false); }
  };

  const openCreate = () => { setEditing(null); setForm(emptyForm); setModal(true); };
  const openEdit   = (d) => {
    setEditing(d);
    setForm({
      name: d.name || '', email: d.email || '', specialty: d.specialty || '',
      department: d.department || '', experience: d.experience ?? '', fees: d.fees ?? '',
      bio: d.bio || '', image: d.image || '',
      qualifications: (d.qualifications || []).join(', '),
      languages:      (d.languages      || []).join(', '),
    });
    setModal(true);
  };
  const closeModal = () => { setModal(false); setEditing(null); };

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSave = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        ...(editing ? { email: undefined } : {}), // login e-mail is managed on the Users page
        qualifications: form.qualifications.split(',').map(s => s.trim()).filter(Boolean),
        languages:      form.languages.split(',').map(s => s.trim()).filter(Boolean),
        experience:     Number(form.experience),
        fees:           Number(form.fees),
      };
      if (editing) {
        await api.put(`/doctors/${editing._id}`, payload);
        toast.success('Doctor updated');
      } else {
        await api.post('/doctors', payload);
        toast.success('Doctor added');
      }
      closeModal();
      fetchDoctors();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this doctor?')) return;
    try {
      await api.delete(`/doctors/${id}`);
      toast.success('Doctor removed');
      setDoctors(ds => ds.filter(d => d._id !== id));
    } catch { toast.error('Delete failed'); }
  };

  const handleToggleStatus = async (doctor) => {
    const next = !doctor.accountActive;
    if (!confirm(next ? `Reactivate ${doctor.name}? They'll be able to log in and appear on the site again.`
                       : `Deactivate ${doctor.name}? They won't be able to log in, and they'll disappear from the public site immediately.`)) return;
    try {
      await api.put(`/doctors/${doctor._id}/status`, { isActive: next });
      setDoctors(ds => ds.map(d => d._id === doctor._id ? { ...d, accountActive: next } : d));
      toast.success(next ? 'Doctor activated' : 'Doctor deactivated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update status');
    }
  };

  const filtered = doctors.filter(d =>
    d.name?.toLowerCase().includes(search.toLowerCase()) ||
    d.specialty?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800 dark:text-white">Doctors</h1>
          <p className="text-gray-500 text-sm mt-0.5 dark:text-gray-400">{doctors.length} doctors registered · anyone whose role is set to “doctor” on the Users page appears here automatically</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Doctor
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or specialty..."
          className="input-field pl-10 py-2.5 max-w-sm" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-left dark:bg-gray-700/50 dark:border-gray-700">
                {['Doctor', 'Specialty', 'Experience', 'Rating', 'Fees', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wide dark:text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">No doctors found</td></tr>
              ) : filtered.map((d, i) => (
                <motion.tr key={d._id} initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay: i*0.04 }}
                  className="hover:bg-gray-50 transition-colors dark:hover:bg-gray-700">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-sm flex-shrink-0">
                        {(d.name || '?').split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800 text-sm dark:text-white">{d.name}</p>
                        <p className="text-xs text-gray-400">{d.department || 'General'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{d.specialty}</td>
                  <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{d.experience} yrs</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                      <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">{d.rating || 0}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">₹{d.fees}</td>
                  <td className="px-5 py-4">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      d.accountActive === false ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'
                    }`}>
                      {d.accountActive === false ? 'Deactivated' : 'Active'}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(d)}
                        className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleToggleStatus(d)}
                        title={d.accountActive === false ? 'Reactivate' : 'Deactivate'}
                        className={`p-1.5 rounded-lg transition-colors ${
                          d.accountActive === false ? 'hover:bg-green-50 text-green-600' : 'hover:bg-orange-50 text-orange-500'
                        }`}>
                        {d.accountActive === false ? <CheckCircle2 className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                      </button>
                      <button onClick={() => handleDelete(d._id)}
                        className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <motion.div initial={{ scale:0.9, opacity:0 }} animate={{ scale:1, opacity:1 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
              <h2 className="text-xl font-display font-bold text-gray-800 dark:text-white">
                {editing ? 'Edit Doctor' : 'Add New Doctor'}
              </h2>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-xl dark:hover:bg-gray-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {[
                  { name:'name',       label:'Full Name',   type:'text',   required:true },
                  { name:'email',      label:'Email',       type:'email',  required:true },
                  { name:'specialty',  label:'Specialty',   type:'text',   required:true },
                  { name:'department', label:'Department',  type:'text'                  },
                  { name:'experience', label:'Experience (yrs)', type:'number'            },
                  { name:'fees',       label:'Consultation Fee (₹)', type:'number'       },
                ].map(({ name, label, type, required }) => (
                  <div key={name}>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5 dark:text-gray-200">
                      {label} {required && <span className="text-red-500">*</span>}
                    </label>
                    <input type={type} name={name} value={form[name] ?? ''} onChange={handleChange}
                      className="input-field disabled:opacity-60 disabled:cursor-not-allowed"
                      required={required && !(editing && name === 'email')}
                      disabled={editing && name === 'email'}
                      title={editing && name === 'email' ? 'Login e-mail is managed on the Users page' : undefined} />
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5 dark:text-gray-200">Bio</label>
                <textarea name="bio" rows={3} value={form.bio || ''} onChange={handleChange}
                  placeholder="Brief doctor biography..." className="input-field resize-none" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5 dark:text-gray-200">Qualifications (comma-separated)</label>
                  <input type="text" name="qualifications" value={form.qualifications || ''} onChange={handleChange}
                    placeholder="MBBS, MD, PhD" className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5 dark:text-gray-200">Languages (comma-separated)</label>
                  <input type="text" name="languages" value={form.languages || ''} onChange={handleChange}
                    placeholder="English, Hindi, Gujarati" className="input-field" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5 dark:text-gray-200">Profile Image URL</label>
                <input type="text" name="image" value={form.image || ''} onChange={handleChange}
                  placeholder="https://example.com/photo.jpg" className="input-field" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2 flex-1 justify-center">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {saving ? 'Saving...' : editing ? 'Update Doctor' : 'Add Doctor'}
                </button>
                <button type="button" onClick={closeModal} className="btn-outline flex-1">Cancel</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
