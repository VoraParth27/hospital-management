import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Edit2, Trash2, Loader2, X, ChevronDown } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const DRUG_TYPES    = ['PARACITAMOL','ASPIRIN','IBUPROFEN','AMOXICILLIN','AZITHROMYCIN','CETIRIZINE','METFORMIN','ATORVASTATIN','OMEPRAZOLE','OTHER'];
const MANUFACTURERS = ['KHANDELWAL','RANBAXY','CIPLA','SUN PHARMA','DR REDDY','LUPIN','ALKEM','MANKIND','ZYDUS','OTHER'];
const ROUTES        = ['oral','sublingual','topical','nasal','injection','intravenous','intramuscular','rectal','ophthalmic','otic'];

const emptyForm = {
  name: '', drug: '', manufacturer: '', doseQuantity: 1,
  patientGroup: 'adult', routeOfAdmin: 'oral',
  dosesPerDay: 1, mgPerUnit: 1, days: 1, isActive: true,
};

export default function AdminMasterData() {
  const [medicines, setMedicines] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [modal,     setModal]     = useState(false);
  const [editing,   setEditing]   = useState(null);
  const [form,      setForm]      = useState(emptyForm);
  const [saving,    setSaving]    = useState(false);

  useEffect(() => { fetchMedicines(); }, []);

  const fetchMedicines = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/medicines');
      setMedicines(data.medicines || []);
    } catch { toast.error('Failed to load medicines'); }
    finally { setLoading(false); }
  };

  const openCreate = () => { setEditing(null); setForm(emptyForm); setModal(true); };
  const openEdit   = (m)  => { setEditing(m);  setForm({ ...m }); setModal(true); };
  const closeModal = ()   => { setModal(false); setEditing(null); };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.drug || !form.manufacturer) {
      toast.error('Name, drug and manufacturer are required'); return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/medicines/${editing._id}`, form);
        toast.success('Medicine updated');
      } else {
        await api.post('/admin/medicines', form);
        toast.success('Medicine added');
      }
      closeModal();
      fetchMedicines();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this medicine?')) return;
    try {
      await api.delete(`/admin/medicines/${id}`);
      toast.success('Deleted');
      setMedicines(ms => ms.filter(m => m._id !== id));
    } catch { toast.error('Delete failed'); }
  };

  const filtered = medicines.filter(m =>
    !search || m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.drug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      {/* Breadcrumb tab */}
      <div className="flex items-center gap-2 mb-6">
        <div className="flex items-center gap-1.5 border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-teal-600 font-medium bg-white dark:bg-gray-800 dark:border-gray-700">
          Medicines
          <ChevronDown className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Medicines Management Card */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-700">
          <div>
            <h2 className="text-base font-bold text-teal-600">Medicines Management</h2>
            <p className="text-xs text-gray-400 mt-0.5">Manage medicines database</p>
          </div>
          <button onClick={openCreate}
            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors">
            <Plus className="w-4 h-4" /> Add Medicine
          </button>
        </div>

        {/* Search */}
        <div className="px-6 py-3 border-b border-gray-100 dark:border-gray-700">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search medicines..."
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50 dark:bg-gray-700/50 dark:border-gray-700" />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-teal-600 text-white text-xs uppercase tracking-wide">
                {['Medicine Name','Drug','Manufacturer','Dose Quantity','Patient Group','Route of Administration','Doses Per Day','MG Per Unit','Days','Active','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {loading ? (
                <tr><td colSpan={11} className="text-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-teal-600" />
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={11} className="text-center py-12 text-sm text-gray-400">No medicines found</td></tr>
              ) : filtered.map((m, i) => (
                <motion.tr key={m._id} initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay: i*0.03 }}
                  className="hover:bg-gray-50 transition-colors text-sm dark:hover:bg-gray-700">
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-white">{m.name}</td>
                  <td className="px-4 py-3 text-gray-600 uppercase text-xs dark:text-gray-300">{m.drug}</td>
                  <td className="px-4 py-3 text-gray-600 uppercase text-xs dark:text-gray-300">{m.manufacturer}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m.doseQuantity}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m.patientGroup}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m.routeOfAdmin}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m.dosesPerDay}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m.mgPerUnit}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m.days}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-semibold ${m.isActive ? 'text-teal-600' : 'text-red-500'}`}>
                      {m.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(m)}
                        className="p-1 hover:bg-blue-50 text-blue-500 rounded transition-colors">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(m._id)}
                        className="p-1 hover:bg-red-50 text-red-400 rounded transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <motion.div initial={{ scale:0.95, opacity:0 }} animate={{ scale:1, opacity:1 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">{editing ? 'Edit Medicine' : 'Add New Medicine'}</h3>
              <button onClick={closeModal} className="p-1.5 hover:bg-gray-100 rounded-lg dark:hover:bg-gray-700"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Medicine Name *</label>
                  <input name="name" value={form.name} onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Drug *</label>
                  <select name="drug" value={form.drug} onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer dark:border-gray-700" required>
                    <option value="">Select drug</option>
                    {DRUG_TYPES.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Manufacturer *</label>
                  <select name="manufacturer" value={form.manufacturer} onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer dark:border-gray-700" required>
                    <option value="">Select manufacturer</option>
                    {MANUFACTURERS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Patient Group</label>
                  <select name="patientGroup" value={form.patientGroup} onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer dark:border-gray-700">
                    <option value="adult">Adult</option>
                    <option value="child">Child</option>
                    <option value="both">Both</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Route of Administration</label>
                  <select name="routeOfAdmin" value={form.routeOfAdmin} onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer dark:border-gray-700">
                    {ROUTES.map(r => <option key={r} value={r} className="capitalize">{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Dose Quantity</label>
                  <input type="number" name="doseQuantity" value={form.doseQuantity} onChange={handleChange} min="1"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Doses Per Day</label>
                  <input type="number" name="dosesPerDay" value={form.dosesPerDay} onChange={handleChange} min="1"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">MG Per Unit</label>
                  <input type="number" name="mgPerUnit" value={form.mgPerUnit} onChange={handleChange} min="1"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Days</label>
                  <input type="number" name="days" value={form.days} onChange={handleChange} min="1"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <input type="checkbox" name="isActive" id="isActive" checked={form.isActive} onChange={handleChange}
                    className="w-4 h-4 accent-teal-600 cursor-pointer" />
                  <label htmlFor="isActive" className="text-sm font-medium text-gray-700 cursor-pointer dark:text-gray-200">Active</label>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving}
                  className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {saving ? 'Saving...' : editing ? 'Update Medicine' : 'Add Medicine'}
                </button>
                <button type="button" onClick={closeModal}
                  className="flex-1 border border-gray-200 text-gray-600 font-semibold py-2.5 rounded-xl hover:bg-gray-50 transition-colors dark:text-gray-300 dark:border-gray-700 dark:hover:bg-gray-700">
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
