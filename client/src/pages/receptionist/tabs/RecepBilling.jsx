// client/src/pages/receptionist/tabs/RecepBilling.jsx
import { useState, useEffect } from 'react';
import { Search, Plus, Eye, Loader2, X, FileText, CreditCard, Download, User, Stethoscope, Calendar } from 'lucide-react';
import api from '../../../utils/api';
import toast from 'react-hot-toast';
import { downloadInvoicePdf } from '../../../utils/invoicePdf';

const fmt = n => `₹${(Number(n)||0).toLocaleString('en-IN')}`;
const STATUS_BADGE = {
  paid:'bg-green-500 text-white', 'fully paid':'bg-green-500 text-white',
  pending:'bg-red-500 text-white', 'not paid':'bg-red-500 text-white',
  partial:'bg-purple-500 text-white', 'partially paid':'bg-purple-500 text-white',
  cancelled:'bg-gray-400 text-white',
};
const STATUS_LABEL = {
  paid:'FULLY PAID', 'fully paid':'FULLY PAID',
  pending:'NOT PAID', 'not paid':'NOT PAID',
  partial:'PARTIALLY PAID', 'partially paid':'PARTIALLY PAID',
  cancelled:'CANCELLED',
};

export function InvoiceDetailModal({ invoice, onClose }) {
  const [hospital, setHospital] = useState({});
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    api.get('/admin/settings').then(({ data }) => setHospital(data.settings || {})).catch(() => {});
  }, []);

  const handleDownload = () => {
    setDownloading(true);
    try {
      downloadInvoicePdf(invoice, hospital);
      toast.success('Invoice downloaded');
    } catch {
      toast.error('Could not generate the PDF');
    }
    setDownloading(false);
  };

  const items = Array.isArray(invoice.items) ? invoice.items : [];

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <div>
            <h3 className="text-base font-bold text-gray-800 dark:text-white">Invoice #{invoice.invoiceNumber}</h3>
            <p className="text-xs text-gray-400">
              {invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '—'}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${STATUS_BADGE[(invoice.status||'').toLowerCase()] || 'bg-gray-400 text-white'}`}>
              {STATUS_LABEL[(invoice.status||'').toLowerCase()] || (invoice.status||'PENDING').toUpperCase()}
            </span>
            <button onClick={handleDownload} disabled={downloading}
              className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors disabled:opacity-60">
              {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />} Download PDF
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
              <p className="text-xs text-gray-400 flex items-center gap-1 mb-1"><User className="w-3 h-3" /> Patient</p>
              <p className="text-sm font-semibold text-gray-800 dark:text-white">{invoice.patientName || '—'}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
              <p className="text-xs text-gray-400 flex items-center gap-1 mb-1"><Stethoscope className="w-3 h-3" /> Doctor</p>
              <p className="text-sm font-semibold text-gray-800 dark:text-white">{invoice.doctorName || '—'}</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Items</p>
            <div className="border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
              {items.length === 0 ? (
                <p className="text-xs text-gray-400 p-3">No items recorded</p>
              ) : items.map((it, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2 text-xs border-b border-gray-50 dark:border-gray-700 last:border-0">
                  <span className="text-gray-700 dark:text-gray-300">{it.description} <span className="text-gray-400">× {it.quantity}</span></span>
                  <span className="font-semibold text-gray-800 dark:text-white">{fmt(it.total ?? (it.quantity||1)*(it.unitPrice||0))}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 text-sm border-t border-gray-100 dark:border-gray-700 pt-3">
            {[['Subtotal', invoice.subtotal], ['Tax (18% GST)', invoice.taxAmount]].map(([l,v]) => (
              <div key={l} className="flex justify-between text-gray-500"><span>{l}</span><span>{fmt(v)}</span></div>
            ))}
            <div className="flex justify-between font-bold text-gray-800 dark:text-white text-base pt-1"><span>Total</span><span>{fmt(invoice.totalAmount)}</span></div>
            <div className="flex justify-between text-green-600"><span>Paid</span><span>{fmt(invoice.paidAmount)}</span></div>
            <div className="flex justify-between text-red-500"><span>Due</span><span>{fmt(invoice.dueAmount)}</span></div>
          </div>

          {invoice.notes && (
            <div className="bg-yellow-50 dark:bg-yellow-900/10 rounded-xl p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">{invoice.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CollectModal({ invoice, onClose, onUpdated }) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [saving, setSaving] = useState(false);
  const handleCollect = async () => {
    if (!amount || Number(amount) <= 0) { toast.error('Enter valid amount'); return; }
    setSaving(true);
    try {
      const paid = (invoice.paidAmount||0) + Number(amount);
      const due  = Math.max(0,(invoice.totalAmount||0) - paid);
      const status = due <= 0 ? 'paid' : 'partial';
      await api.put(`/finance/invoices/${invoice._id}`, { paidAmount:paid, dueAmount:due, status, paymentMethod:method });
      toast.success('Payment collected!');
      onUpdated({ ...invoice, paidAmount:paid, dueAmount:due, status });
      onClose();
    } catch { toast.error('Failed'); }
    setSaving(false);
  };
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm max-h-[90vh] overflow-y-auto p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-gray-800 dark:text-white">Collect Payment</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-4 h-4"/></button>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 mb-4 text-xs space-y-1">
          <p>Invoice: <span className="font-mono font-bold">{invoice.invoiceNumber}</span></p>
          <p>Patient: <span className="font-semibold">{invoice.patientName}</span></p>
          <div className="flex gap-5 mt-2">
            <span>Total: <b>{fmt(invoice.totalAmount)}</b></span>
            <span className="text-green-600">Paid: <b>{fmt(invoice.paidAmount)}</b></span>
            <span className="text-red-500">Due: <b>{fmt(invoice.dueAmount)}</b></span>
          </div>
        </div>
        <div className="space-y-3 mb-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Amount (₹) *</label>
            <input type="number" value={amount} onChange={e=>setAmount(e.target.value)} placeholder={`Max ${fmt(invoice.dueAmount)}`}
              className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Method</label>
            <select value={method} onChange={e=>setMethod(e.target.value)}
              className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer">
              {['cash','card','upi','netbanking','cheque'].map(m=><option key={m} value={m}>{m.charAt(0).toUpperCase()+m.slice(1)}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={handleCollect} disabled={saving}
            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-60 text-sm">
            {saving&&<Loader2 className="w-4 h-4 animate-spin"/>} Collect
          </button>
          <button onClick={onClose} className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold py-2.5 rounded-xl text-sm">Cancel</button>
        </div>
      </div>
    </div>
  );
}

function CreateBillModal({ onClose, onCreated }) {
  const [form,  setForm]  = useState({ patientName:'', doctorName:'', notes:'' });
  const [items, setItems] = useState([]);
  const [item,  setItem]  = useState({ description:'', quantity:1, unitPrice:'' });
  const [saving,setSaving]= useState(false);
  const subtotal = items.reduce((s,i)=>s+(i.total||0),0);
  const tax      = Math.round(subtotal*0.18);
  const total    = subtotal + tax;

  const addItem = () => {
    if (!item.description||!item.unitPrice){toast.error('Description & price required');return;}
    setItems(a=>[...a,{...item,unitPrice:Number(item.unitPrice),total:Number(item.quantity)*Number(item.unitPrice)}]);
    setItem({description:'',quantity:1,unitPrice:''});
  };

  const handleSave = async () => {
    if (!form.patientName){toast.error('Patient required');return;}
    if (items.length===0){toast.error('Add at least one item');return;}
    setSaving(true);
    try {
      const {data} = await api.post('/finance/invoices',{
        invoiceNumber:`INV-${Date.now()}`, ...form,
        items, subtotal, taxAmount:tax, totalAmount:total,
        paidAmount:0, dueAmount:total, status:'pending',
      });
      toast.success('Bill created!'); onCreated(data.invoice); onClose();
    } catch(err){toast.error(err.response?.data?.message||'Failed');}
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 pt-8 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-xl mb-4">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <h3 className="text-base font-bold text-gray-800 dark:text-white">Create New Bill</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-4 h-4"/></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Patient Name *</label>
              <input value={form.patientName} onChange={e=>setForm(f=>({...f,patientName:e.target.value}))} placeholder="Patient name"
                className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400"/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Doctor</label>
              <input value={form.doctorName} onChange={e=>setForm(f=>({...f,doctorName:e.target.value}))} placeholder="Doctor name"
                className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400"/>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Add Items</label>
            <div className="flex gap-2 mb-2">
              <input value={item.description} onChange={e=>setItem(i=>({...i,description:e.target.value}))} placeholder="Item description"
                className="flex-1 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400"/>
              <input type="number" min="1" value={item.quantity} onChange={e=>setItem(i=>({...i,quantity:Number(e.target.value)}))} placeholder="Qty"
                className="w-14 border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400"/>
              <input type="number" value={item.unitPrice} onChange={e=>setItem(i=>({...i,unitPrice:e.target.value}))} placeholder="₹ Price"
                className="w-24 border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400"/>
              <button onClick={addItem} className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-3 py-2 rounded-lg"><Plus className="w-3.5 h-3.5"/></button>
            </div>
            {items.length>0&&(
              <div className="border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden text-xs">
                {items.map((it,i)=>(
                  <div key={i} className="flex items-center justify-between px-3 py-2 border-b border-gray-50 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <span className="text-gray-700 dark:text-white flex-1">{it.description}</span>
                    <span className="text-gray-400 mx-4">{it.quantity} × {fmt(it.unitPrice)}</span>
                    <span className="font-semibold text-gray-800 dark:text-white w-20 text-right">{fmt(it.total)}</span>
                    <button onClick={()=>setItems(a=>a.filter((_,j)=>j!==i))} className="ml-2 text-red-400"><X className="w-3 h-3"/></button>
                  </div>
                ))}
                <div className="px-3 py-2 bg-gray-50 dark:bg-gray-700 text-right space-y-0.5">
                  <p className="text-gray-400">Subtotal: <b className="text-gray-700 dark:text-white">{fmt(subtotal)}</b></p>
                  <p className="text-gray-400">Tax 18%: <b className="text-gray-700 dark:text-white">{fmt(tax)}</b></p>
                  <p className="font-bold text-sm text-teal-600">Total: {fmt(total)}</p>
                </div>
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Notes</label>
            <textarea rows={2} value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Additional notes..."
              className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none"/>
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={handleSave} disabled={saving}
              className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-60 text-sm transition-colors">
              {saving&&<Loader2 className="w-4 h-4 animate-spin"/>} Create Bill
            </button>
            <button onClick={onClose} className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold py-2.5 rounded-xl text-sm">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RecepBilling() {
  const [invoices,    setInvoices]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [showCreate,  setShowCreate]  = useState(false);
  const [collectInv,  setCollectInv]  = useState(null);
  const [viewInv,      setViewInv]     = useState(null);

  useEffect(() => { fetchInvoices(); }, []);

  const fetchInvoices = async () => {
    setLoading(true);
    try { const {data} = await api.get('/finance/invoices?limit=50'); setInvoices(data.invoices||[]); }
    catch {}
    setLoading(false);
  };

  const filtered = invoices.filter(inv =>
    !search || inv.invoiceNumber?.toLowerCase().includes(search.toLowerCase()) ||
    inv.patientName?.toLowerCase().includes(search.toLowerCase())
  );

  const getStatus = (s) => {
    const k = (s||'').toLowerCase();
    return { label: STATUS_LABEL[k]||(s||'—').toUpperCase(), color: STATUS_BADGE[k]||'bg-gray-200 text-gray-600' };
  };

  const needCollect = (s) => ['pending','not paid','partial','partially paid'].includes((s||'').toLowerCase());

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-800">
      <div className="border-b border-gray-200 dark:border-gray-700 px-5 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-800 dark:text-white">Billing & Invoices</h1>
          <p className="text-xs text-gray-400">Manage patient bills and payments</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search invoices..."
              className="pl-9 pr-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-xs bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400 w-56"/>
          </div>
          <button onClick={()=>setShowCreate(true)}
            className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors">
            <Plus className="w-3.5 h-3.5"/> + Create New Bill
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-auto">
        {loading ? <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-teal-500"/></div> : (
          <table className="w-full min-w-[720px]">
            <thead className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 z-10">
              <tr className="text-xs text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wide">
                {['INVOICE NO','PATIENT NAME','DATE','TOTAL COST','PAID','DUE','STATUS','ACTIONS'].map(h=>(
                  <th key={h} className="px-5 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {filtered.length===0 ? (
                <tr><td colSpan={8} className="text-center py-12">
                  <FileText className="w-10 h-10 text-gray-200 mx-auto mb-2"/>
                  <p className="text-sm text-gray-400">No invoices found. Click "Create New Bill" to start.</p>
                </td></tr>
              ) : filtered.map((inv,i)=>{
                const st = getStatus(inv.status);
                return (
                  <tr key={inv._id||i} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="px-5 py-3 text-xs font-bold text-teal-700 dark:text-teal-400">#{inv.invoiceNumber}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center text-xs font-bold text-gray-600 dark:text-gray-300">{(inv.patientName||'?')[0].toUpperCase()}</div>
                        <span className="text-sm font-medium text-gray-800 dark:text-white">{inv.patientName||'—'}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-500">{inv.createdAt?new Date(inv.createdAt).toLocaleDateString('en-IN',{day:'2-digit',month:'2-digit',year:'numeric'}):'—'}</td>
                    <td className="px-5 py-3 text-sm font-semibold text-gray-800 dark:text-white">{fmt(inv.totalAmount)}</td>
                    <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{fmt(inv.paidAmount)}</td>
                    <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{fmt(inv.dueAmount)}</td>
                    <td className="px-5 py-3"><span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.color}`}>{st.label}</span></td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1.5">
                        {needCollect(inv.status)&&<button onClick={()=>setCollectInv(inv)} className="flex items-center gap-1 text-xs bg-teal-600 hover:bg-teal-700 text-white font-semibold px-3 py-1.5 rounded-lg transition-colors"><CreditCard className="w-3 h-3"/> Collect</button>}
                        <button onClick={()=>setViewInv(inv)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 rounded-lg transition-colors"><Eye className="w-3.5 h-3.5"/></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showCreate&&<CreateBillModal onClose={()=>setShowCreate(false)} onCreated={inv=>setInvoices(a=>[inv,...a])}/>}
      {collectInv&&<CollectModal invoice={collectInv} onClose={()=>setCollectInv(null)} onUpdated={updated=>setInvoices(a=>a.map(x=>x._id===updated._id?updated:x))}/>}
      {viewInv&&<InvoiceDetailModal invoice={viewInv} onClose={()=>setViewInv(null)}/>}
    </div>
  );
}
