// client/src/pages/admin/AdminFinance.jsx — LIVE DB DATA
import { useState, useEffect, useCallback } from 'react';
import { TrendingUp, CheckCircle, Clock, RefreshCw, Loader2, FileText, DollarSign, Users, Download } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { downloadInvoicePdf } from '../../utils/invoicePdf';

const fmt = n => `₹${(Number(n)||0).toLocaleString('en-IN')}`;

export default function AdminFinance() {
  const [overview,  setOverview]  = useState(null);
  const [invoices,  setInvoices]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [tab,       setTab]       = useState('overview');
  const [page,      setPage]      = useState(1);
  const [total,     setTotal]     = useState(0);
  const [filter,    setFilter]    = useState('all');
  const [hospital,  setHospital]  = useState({});
  const LIMIT = 15;

  useEffect(() => { api.get('/admin/settings').then(({data})=>setHospital(data.settings||{})).catch(()=>{}); }, []);

  const handleDownload = (inv) => {
    try { downloadInvoicePdf(inv, hospital); }
    catch { toast.error('Could not generate the PDF'); }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, inv] = await Promise.allSettled([
        api.get('/finance/overview'),
        api.get(`/finance/invoices?page=${page}&limit=${LIMIT}${filter!=='all'?`&status=${filter}`:''}`),
      ]);
      if (ov.status==='fulfilled')  setOverview(ov.value.data);
      if (inv.status==='fulfilled') { setInvoices(inv.value.data.invoices||[]); setTotal(inv.value.data.total||0); }
    } catch {}
    setLoading(false);
  }, [page, filter]);

  useEffect(() => { load(); }, [load]);

  const ov = overview?.overview || {};
  const ds = overview?.doctorStats || [];
  const STATUS_COLOR = {
    paid:'bg-green-100 text-green-700','fully paid':'bg-green-100 text-green-700',
    partial:'bg-purple-100 text-purple-700','partially paid':'bg-purple-100 text-purple-700',
    pending:'bg-red-100 text-red-600','not paid':'bg-red-100 text-red-600',
    cancelled:'bg-gray-100 text-gray-500',
  };
  const getColor = s => STATUS_COLOR[(s||'').toLowerCase()] || 'bg-gray-100 text-gray-500';
  const totalPages = Math.ceil(total/LIMIT);

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-gray-800 dark:text-white">Finance & Billing</h1>
          <p className="text-sm text-gray-400">{total} total invoices</p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 text-xs border border-gray-200 dark:border-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400">
          <RefreshCw className="w-3 h-3" /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-5">
        {['overview','invoices'].map(t=>(
          <button key={t} onClick={()=>{setTab(t);setPage(1);}}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors capitalize ${tab===t?'bg-teal-600 text-white':'border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>
            {t==='overview'?'Finance Overview':'Invoice List'}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab==='overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {label:'Total Revenue',  value:fmt(ov.totalRevenue),  icon:TrendingUp, color:'text-teal-600',   bg:'bg-teal-50 dark:bg-teal-900/20'   },
              {label:'Collected',      value:fmt(ov.totalCollected), icon:CheckCircle,color:'text-green-600',  bg:'bg-green-50 dark:bg-green-900/20'  },
              {label:'Pending',        value:fmt(ov.totalPending),   icon:Clock,      color:'text-orange-500', bg:'bg-orange-50 dark:bg-orange-900/20'},
              {label:'Invoices',       value:ov.invoiceCount||0,     icon:FileText,   color:'text-blue-600',   bg:'bg-blue-50 dark:bg-blue-900/20'   },
            ].map(({label,value,icon:Icon,color,bg})=>(
              <div key={label} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
                <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-3`}>
                  <Icon className={`w-5 h-5 ${color}`}/>
                </div>
                <p className="text-2xl font-extrabold text-gray-800 dark:text-white">{loading?'...':value}</p>
                <p className="text-xs text-gray-400 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {ds.length>0 && (
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                <h2 className="text-sm font-bold text-gray-800 dark:text-white">Doctor-wise Revenue</h2>
              </div>
              <div className="divide-y divide-gray-50 dark:divide-gray-700">
                {ds.map((d,i)=>(
                  <div key={i} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-700 dark:text-teal-400 text-xs font-bold">
                        {(d._id||'D')[0]?.toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-800 dark:text-white">{d._id||'—'}</p>
                        <p className="text-xs text-gray-400">{d.specialty} · {d.count} invoices</p>
                      </div>
                    </div>
                    <div className="flex gap-6 text-right">
                      <div><p className="text-xs font-bold text-gray-800 dark:text-white">{fmt(d.totalBilled)}</p><p className="text-xs text-gray-400">Billed</p></div>
                      <div><p className="text-xs font-bold text-green-600">{fmt(d.totalCollected)}</p><p className="text-xs text-gray-400">Collected</p></div>
                      <div><p className="text-xs font-bold text-orange-500">{fmt(d.totalPending)}</p><p className="text-xs text-gray-400">Pending</p></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && ds.length===0 && (
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-10 text-center">
              <TrendingUp className="w-10 h-10 text-gray-200 mx-auto mb-3"/>
              <p className="text-sm text-gray-400">No finance data. Import invoices.json into MongoDB.</p>
            </div>
          )}
        </div>
      )}

      {/* Invoice list */}
      {tab==='invoices' && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden">
          {/* Filter */}
          <div className="flex gap-1 px-5 py-3 border-b border-gray-100 dark:border-gray-700 overflow-x-auto">
            {['all','paid','partial','pending','cancelled'].map(f=>(
              <button key={f} onClick={()=>{setFilter(f);setPage(1);}}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors capitalize ${filter===f?'bg-teal-600 text-white':'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                {f==='all'?'All Invoices':f}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-teal-600 text-white text-xs uppercase">
                  {['Invoice','Patient','Doctor','Total','Paid','Due','Status','Date',''].map(h=>(
                    <th key={h} className="px-4 py-3 text-left font-semibold whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
                {loading ? Array.from({length:5}).map((_,i)=>(
                  <tr key={i} className="animate-pulse">
                    {[1,2,3,4,5,6,7,8,9].map(j=><td key={j} className="px-4 py-3"><div className="h-3 bg-gray-200 dark:bg-gray-700 rounded"/></td>)}
                  </tr>
                )) : invoices.length===0 ? (
                  <tr><td colSpan={9} className="text-center py-12">
                    <FileText className="w-10 h-10 text-gray-200 mx-auto mb-2"/>
                    <p className="text-sm text-gray-400">No invoices. Import invoices.json into MongoDB.</p>
                  </td></tr>
                ) : invoices.map((inv,i)=>(
                  <tr key={inv._id||i} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 text-xs">
                    <td className="px-4 py-3 font-mono font-bold text-teal-600 dark:text-teal-400">#{inv.invoiceNumber}</td>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-white">{inv.patientName||'—'}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{inv.doctorName||'—'}</td>
                    <td className="px-4 py-3 font-bold text-gray-800 dark:text-white">{fmt(inv.totalAmount)}</td>
                    <td className="px-4 py-3 text-green-600 font-semibold">{fmt(inv.paidAmount)}</td>
                    <td className="px-4 py-3 text-orange-500 font-semibold">{fmt(inv.dueAmount)}</td>
                    <td className="px-4 py-3"><span className={`font-bold px-2 py-0.5 rounded-full capitalize ${getColor(inv.status)}`}>{inv.status||'—'}</span></td>
                    <td className="px-4 py-3 text-gray-400">{inv.createdAt?new Date(inv.createdAt).toLocaleDateString('en-IN'):'—'}</td>
                    <td className="px-4 py-3">
                      <button onClick={()=>handleDownload(inv)} className="flex items-center gap-1 text-teal-600 hover:text-teal-700 font-semibold">
                        <Download className="w-3.5 h-3.5" /> PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          {totalPages>1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-700">
              <p className="text-xs text-gray-400">Page {page} of {totalPages} · {total} invoices</p>
              <div className="flex gap-1">
                <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg disabled:opacity-40 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700">Prev</button>
                <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className="px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg disabled:opacity-40 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700">Next</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
