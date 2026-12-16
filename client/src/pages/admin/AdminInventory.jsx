import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Edit2, Trash2, Loader2, X } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const emptyForm = {
  medicineName: '', manufacturer: '', batchNo: '',
  stock: 0, unit: 'units', expiryDate: '',
  purchasePrice: 0, sellingPrice: 0,
  status: 'active', supplier: '', location: '',
};

export default function AdminInventory() {
  const [items,    setItems]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [statusF,  setStatusF]  = useState('active');
  const [modal,    setModal]    = useState(false);
  const [editing,  setEditing]  = useState(null);
  const [form,     setForm]     = useState(emptyForm);
  const [saving,   setSaving]   = useState(false);
  const [medicines,setMedicines]= useState([]);

  useEffect(() => { fetchItems(); }, [statusF]);
  useEffect(() => {
    api.get('/admin/medicines').then(({ data }) => setMedicines(data.medicines || [])).catch(() => {});
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusF !== 'all') params.status = statusF;
      if (search) params.search = search;
      const { data } = await api.get('/admin/inventory', { params });
      setItems(data.items || []);
    } catch { toast.error('Failed to load inventory'); }
    finally { setLoading(false); }
  };

  const openCreate = () => { setEditing(null); setForm(emptyForm); setModal(true); };
  const openEdit   = (i)  => { setEditing(i); setForm({ ...i, expiryDate: i.expiryDate ? new Date(i.expiryDate).toISOString().split('T')[0] : '' }); setModal(true); };
  const closeModal = ()   => { setModal(false); setEditing(null); };

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.medicineName || !form.batchNo) { toast.error('Medicine name and batch number required'); return; }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/inventory/${editing._id}`, form);
        toast.success('Item updated');
      } else {
        // Get first medicine ID or use placeholder
        const medicine = medicines.find(m => m.name.toLowerCase().includes(form.medicineName.toLowerCase()));
        await api.post('/admin/inventory', { ...form, medicine: medicine?._id || medicines[0]?._id });
        toast.success('Item added to inventory');
      }
      closeModal();
      fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this inventory item?')) return;
    try {
      await api.delete(`/admin/inventory/${id}`);
      setItems(is => is.filter(i => i._id !== id));
      toast.success('Item removed');
    } catch { toast.error('Delete failed'); }
  };

  const STATUS_COLORS = {
    active:       'bg-green-100 text-green-700',
    expired:      'bg-red-100 text-red-600',
    low_stock:    'bg-yellow-100 text-yellow-700',
    out_of_stock: 'bg-gray-100 text-gray-500',
  };

  const filtered = items.filter(i =>
    !search || i.medicineName?.toLowerCase().includes(search.toLowerCase()) || i.batchNo?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">Inventory Management</h1>
        <p className="text-sm text-gray-400 mt-0.5">Manage hospital inventory, stock levels, and supplies</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Search Inventory</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <input value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && fetchItems()}
                  placeholder="Search by medicine name, batch number..."
                  className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50 dark:bg-gray-700/50 dark:border-gray-700"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Status Filter</label>
              <select value={statusF} onChange={e => setStatusF(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer bg-gray-50 dark:bg-gray-700/50 dark:border-gray-700">
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="low_stock">Low Stock</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>
          </div>
          <button onClick={openCreate}
            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap self-end">
            <Plus className="w-4 h-4" /> + Add Item
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-teal-600 text-white text-xs uppercase tracking-wide">
                {['Medicine','Manufacturer','Batch No.','Stock','Unit','Expiry','Status','Actions'].map(h => (
                  <th key={h} className="px-5 py-3 text-left font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-teal-600" />
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-16 text-sm text-gray-400">
                    No inventory items found
                  </td>
                </tr>
              ) : filtered.map((item, i) => (
                <motion.tr key={item._id}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                  className="hover:bg-gray-50 text-sm dark:hover:bg-gray-700">
                  <td className="px-5 py-3 font-medium text-gray-800 dark:text-white">{item.medicineName}</td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{item.manufacturer || '—'}</td>
                  <td className="px-5 py-3 text-gray-600 font-mono text-xs dark:text-gray-300">{item.batchNo}</td>
                  <td className="px-5 py-3">
                    <span className={`font-bold ${item.stock < 10 ? 'text-red-600' : item.stock < 50 ? 'text-yellow-600' : 'text-gray-800'}`}>
                      {item.stock}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{item.unit}</td>
                  <td className="px-5 py-3 text-gray-600 text-xs dark:text-gray-300">
                    {item.expiryDate ? new Date(item.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${STATUS_COLORS[item.status] || 'bg-gray-100 text-gray-600'}`}>
                      {item.status?.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(item)}
                        className="p-1.5 hover:bg-blue-50 text-blue-500 rounded-lg transition-colors">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(item._id)}
                        className="p-1.5 hover:bg-red-50 text-red-400 rounded-lg transition-colors">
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
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">
                {editing ? 'Edit Inventory Item' : 'Add Inventory Item'}
              </h3>
              <button onClick={closeModal} className="p-1.5 hover:bg-gray-100 rounded-lg dark:hover:bg-gray-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Medicine Name *</label>
                  <input name="medicineName" value={form.medicineName} onChange={handleChange} required
                    list="medicine-list"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
                  <datalist id="medicine-list">
                    {medicines.map(m => <option key={m._id} value={m.name} />)}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Manufacturer</label>
                  <input name="manufacturer" value={form.manufacturer} onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Batch Number *</label>
                  <input name="batchNo" value={form.batchNo} onChange={handleChange} required
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 font-mono dark:border-gray-700" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Stock Quantity</label>
                  <input type="number" name="stock" value={form.stock} onChange={handleChange} min="0"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Unit</label>
                  <select name="unit" value={form.unit} onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer dark:border-gray-700">
                    {['units','tablets','capsules','ml','mg','strips','bottles','vials','ampoules','sachets'].map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Expiry Date</label>
                  <input type="date" name="expiryDate" value={form.expiryDate} onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Purchase Price (₹)</label>
                  <input type="number" name="purchasePrice" value={form.purchasePrice} onChange={handleChange} min="0"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Selling Price (₹)</label>
                  <input type="number" name="sellingPrice" value={form.sellingPrice} onChange={handleChange} min="0"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Supplier</label>
                  <input name="supplier" value={form.supplier} onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Status</label>
                  <select name="status" value={form.status} onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer dark:border-gray-700">
                    <option value="active">Active</option>
                    <option value="low_stock">Low Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving}
                  className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-60">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {saving ? 'Saving...' : editing ? 'Update Item' : 'Add to Inventory'}
                </button>
                <button type="button" onClick={closeModal}
                  className="flex-1 border border-gray-200 text-gray-600 font-semibold py-2.5 rounded-xl hover:bg-gray-50 dark:text-gray-300 dark:border-gray-700 dark:hover:bg-gray-700">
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
