// client/src/pages/admin/AdminUsersPage.jsx — COMPLETE WITH ALL ACTIONS WORKING
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, Shield, Key,
  Plus, Search, Edit2, Trash2, Eye, Loader2,
  X, RefreshCw, Download, Trash, CheckCircle,
  XCircle, ChevronDown, UserCheck, UserX, AlertTriangle,
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const TABS = [
  { id: 'overview',    label: 'Overview',    icon: LayoutDashboard },
  { id: 'users',       label: 'Users',       icon: Users           },
  { id: 'groups',      label: 'Groups',      icon: Shield          },
  { id: 'permissions', label: 'Permissions', icon: Key             },
];

export default function AdminUsersPage() {
  const [tab, setTab] = useState('overview');
  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="mb-5">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">User Management</h1>
        <p className="text-sm text-gray-400 mt-0.5">Manage users, roles, permissions and access control</p>
      </div>
      <div className="flex items-center gap-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-1 w-fit mb-6">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === id
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-700 dark:hover:text-gray-200'
            }`}>
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>
      {tab === 'overview'    && <OverviewTab setTab={setTab} />}
      {tab === 'users'       && <UsersTab />}
      {tab === 'groups'      && <GroupsTab />}
      {tab === 'permissions' && <PermissionsTab />}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// OVERVIEW TAB
// ─────────────────────────────────────────────────────────────────────────────
function OverviewTab({ setTab }) {
  const [stats,   setStats]   = useState({});
  const [logs,    setLogs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/admin/users?limit=1'),
      api.get('/admin/activity-logs?limit=50'),
    ]).then(([u, l]) => {
      setStats(u.data.stats || {});
      setLogs(l.data.logs  || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const clearLogs = async () => {
    if (!confirm('Clear all activity logs?')) return;
    try {
      await api.delete('/admin/activity-logs');
      setLogs([]);
      toast.success('Logs cleared');
    } catch { toast.error('Failed to clear logs'); }
  };

  const filteredLogs = logs.filter(l =>
    !search || [l.activity, l.description, l.userEmail, l.userName, l.resource]
      .some(v => v?.toLowerCase().includes(search.toLowerCase()))
  );

  const STAT_CARDS = [
    { label:'Total Users',   value: stats.totalUsers    || 0, color:'text-teal-600',   bg:'bg-teal-50 dark:bg-teal-900/30'   },
    { label:'Active Users',  value: stats.activeUsers   || 0, color:'text-green-600',  bg:'bg-green-50 dark:bg-green-900/30'  },
    { label:'Groups',        value: stats.groups        || 0, color:'text-purple-600', bg:'bg-purple-50 dark:bg-purple-900/30'},
    { label:'Permissions',   value: stats.permissions   || 0, color:'text-orange-600', bg:'bg-orange-50 dark:bg-orange-900/30'},
    { label:'Policies',      value: 8,                        color:'text-red-600',    bg:'bg-red-50 dark:bg-red-900/30'     },
    { label:'Activity Logs', value: stats.activityLogs  || logs.length || 0, color:'text-blue-600', bg:'bg-blue-50 dark:bg-blue-900/30' },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {STAT_CARDS.map((s, i) => (
          <motion.div key={s.label} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}}
            className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <p className={`text-xs font-semibold ${s.color}`}>{s.label}</p>
            <p className="text-3xl font-extrabold text-gray-800 dark:text-white mt-1">{s.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700 gap-3">
          <div>
            <h3 className="text-sm font-bold text-gray-800 dark:text-white">Recent Activity Logs</h3>
            <p className="text-xs text-gray-400">All logins, actions and system events</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={clearLogs}
              className="flex items-center gap-1.5 text-xs border border-red-200 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20">
              <Trash className="w-3 h-3" /> Clear Logs
            </button>
            <button onClick={() => { setLoading(true); api.get('/admin/activity-logs?limit=50').then(({data}) => setLogs(data.logs||[])).finally(()=>setLoading(false)); }}
              className="flex items-center gap-1.5 text-xs border border-gray-200 dark:border-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400">
              <RefreshCw className="w-3 h-3" /> Refresh
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search in activity descriptions..."
              className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50 dark:bg-gray-700 dark:text-white" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-teal-600 text-white text-xs uppercase tracking-wide">
                {['User','Activity','Resource','Status','Time'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                <tr><td colSpan={5} className="text-center py-10"><Loader2 className="w-5 h-5 animate-spin mx-auto text-teal-500" /></td></tr>
              ) : filteredLogs.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-10 text-sm text-gray-400">No activity logs found</td></tr>
              ) : filteredLogs.map((log, i) => (
                <tr key={log._id || i} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 text-sm">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-700 dark:text-teal-400 text-xs font-bold flex-shrink-0">
                        {(log.userName || log.userEmail || 'U')[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-medium text-gray-800 dark:text-white">{log.userName || log.userEmail}</p>
                        <p className="text-xs text-gray-400">{log.userEmail}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs font-medium text-gray-800 dark:text-white">{log.activity}</p>
                    <p className="text-xs text-gray-400">{log.description}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400">{log.resource || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${
                      log.status === 'success' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      log.status === 'failed'  ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>{log.status}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">
                    {log.createdAt ? new Date(log.createdAt).toLocaleString('en-IN', {day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// USERS TAB — with View modal, Role dropdown, Active/Inactive toggle
// ─────────────────────────────────────────────────────────────────────────────
function UsersTab() {
  const [users,     setUsers]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [roleF,     setRoleF]     = useState('all');
  const [statusF,   setStatusF]   = useState('all');
  const [total,     setTotal]     = useState(0);
  const [page,      setPage]      = useState(1);
  // Modals
  const [viewUser,  setViewUser]  = useState(null);
  const [editUser,  setEditUser]  = useState(null);
  const [createMod, setCreateMod] = useState(false);
  const [delUser,   setDelUser]   = useState(null);
  const [saving,    setSaving]    = useState(false);
  const [createForm, setCreateForm] = useState({ name:'', email:'', password:'', role:'patient', phone:'' });

  const LIMIT = 20;
  const ROLES = ['all','admin','doctor','receptionist','patient'];
  const ROLE_COLORS = {
    admin:'bg-blue-100 text-blue-700', doctor:'bg-green-100 text-green-700',
    receptionist:'bg-purple-100 text-purple-700', patient:'bg-gray-100 text-gray-600'
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (roleF   !== 'all') params.role   = roleF;
      if (statusF !== 'all') params.status = statusF;
      if (search)  params.search = search;
      const { data } = await api.get('/admin/users', { params });
      setUsers(data.users || []);
      setTotal(data.total || 0);
    } catch { toast.error('Failed to load users'); }
    setLoading(false);
  }, [page, roleF, statusF, search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // ── Change role ────────────────────────────────────────────────────────────
  const changeRole = async (userId, newRole) => {
    try {
      const { data: res } = await api.put(`/admin/users/${userId}`, { role: newRole });
      setUsers(us => us.map(u => u._id === userId ? { ...u, role: newRole, patientId: res.user?.patientId ?? u.patientId } : u));
      await api.post('/admin/activity-logs/manual', { activity:'Role Changed', description:`Role changed to ${newRole}`, resource:'Users', status:'success' }).catch(()=>{});
      toast.success(res.doctorProfileCreated
        ? 'Role changed to doctor — profile created. Complete it under Doctors.'
        : `Role changed to ${newRole}`);
    } catch (err) { toast.error(err.response?.data?.message || 'Role change failed'); }
  };

  // ── Toggle active/inactive ────────────────────────────────────────────────
  const toggleStatus = async (userId, current) => {
    try {
      await api.put(`/admin/users/${userId}`, { isActive: !current });
      setUsers(us => us.map(u => u._id === userId ? { ...u, isActive: !current } : u));
      await api.post('/admin/activity-logs/manual', { activity: current ? 'User Deactivated' : 'User Activated', description:`User ${current ? 'deactivated' : 'activated'}`, resource:'Users', status:'success' }).catch(()=>{});
      toast.success(current ? 'User deactivated' : 'User activated');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to update status'); }
  };

  // ── Delete user ─────────────────────────────────────────────────────────────
  const deleteUser = async () => {
    if (!delUser) return;
    try {
      await api.delete(`/admin/users/${delUser._id}`);
      setUsers(us => us.filter(u => u._id !== delUser._id));
      setDelUser(null);
      toast.success('User deleted');
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  // ── Create user ─────────────────────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/admin/users', createForm);
      if (data.success) {
        toast.success('User created!');
        setCreateMod(false);
        setCreateForm({ name:'', email:'', password:'', role:'patient', phone:'' });
        fetchUsers();
      } else {
        toast.error(data.message || 'Create failed');
      }
    } catch (err) { toast.error(err.response?.data?.message || 'Create failed'); }
    setSaving(false);
  };

  // ── Update user ─────────────────────────────────────────────────────────────
  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/admin/users/${editUser._id}`, editUser);
      toast.success('User updated!');
      setEditUser(null);
      fetchUsers(); // reload so role-driven fields (patient id, doctor profile) are accurate
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    setSaving(false);
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <div>
            <h2 className="text-base font-bold text-gray-800 dark:text-white">Users Management</h2>
            <p className="text-xs text-gray-400">{total} users in the system</p>
          </div>
          <button onClick={() => setCreateMod(true)}
            className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
            <Plus className="w-4 h-4" /> Create User
          </button>
        </div>

        {/* Filters */}
        <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search by name or email..."
                className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white dark:bg-gray-700 dark:text-white" />
            </div>
            <select value={roleF} onChange={e => { setRoleF(e.target.value); setPage(1); }}
              className="border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer bg-white dark:bg-gray-700 dark:text-white">
              {ROLES.map(r => <option key={r} value={r}>{r === 'all' ? 'All Roles' : r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
            </select>
            <select value={statusF} onChange={e => { setStatusF(e.target.value); setPage(1); }}
              className="border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer bg-white dark:bg-gray-700 dark:text-white">
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <button onClick={() => { setSearch(''); setRoleF('all'); setStatusF('all'); setPage(1); }}
              className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-600 px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
              <RefreshCw className="w-3 h-3" /> Reset
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">Showing {users.length} of {total} users</p>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-teal-600 text-white text-xs uppercase tracking-wide">
                {['User','Role','Status','Groups','Permissions','Created','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                Array.from({length:5}).map((_,i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({length:7}).map((_,j) => (
                      <td key={j} className="px-4 py-3"><div className="h-3 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-sm text-gray-400">No users found</td></tr>
              ) : users.map(u => (
                <tr key={u._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 text-sm">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-700 dark:text-teal-400 text-xs font-bold">
                        {u.name?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800 dark:text-white text-xs">{u.name}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {/* ── Role dropdown ── */}
                    <div className="relative">
                      <select
                        value={u.role}
                        onChange={e => changeRole(u._id, e.target.value)}
                        className={`text-xs font-bold px-2.5 py-1 rounded-full cursor-pointer border-0 outline-none appearance-none pr-5 ${ROLE_COLORS[u.role] || 'bg-gray-100 text-gray-600'}`}
                      >
                        {['admin','doctor','receptionist','patient'].map(r => (
                          <option key={r} value={r}>{r.charAt(0).toUpperCase()+r.slice(1)}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-1 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none text-current opacity-60" />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleStatus(u._id, u.isActive)}
                      className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                        u.isActive
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 hover:bg-green-200'
                          : 'bg-red-100 text-red-600 dark:bg-red-900/30 hover:bg-red-200'
                      }`}>
                      {u.isActive ? <><CheckCircle className="w-3 h-3" /> Active</> : <><XCircle className="w-3 h-3" /> Inactive</>}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 px-2 py-0.5 rounded-full font-medium capitalize">
                      {u.role === 'admin' ? 'Administrators' : u.role === 'doctor' ? 'Doctors' : u.role === 'receptionist' ? 'Receptionists' : 'Patients'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400 dark:text-gray-500">No permissions</td>
                  <td className="px-4 py-3 text-xs text-gray-400">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN') : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {/* VIEW */}
                      <button onClick={() => setViewUser(u)}
                        title="View details"
                        className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-500 rounded-lg transition-colors">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {/* EDIT */}
                      <button onClick={() => setEditUser({ ...u })}
                        title="Edit user"
                        className="p-1.5 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 text-yellow-500 rounded-lg transition-colors">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {/* TOGGLE STATUS */}
                      <button onClick={() => toggleStatus(u._id, u.isActive)}
                        title={u.isActive ? 'Deactivate' : 'Activate'}
                        className={`p-1.5 rounded-lg transition-colors ${u.isActive ? 'hover:bg-orange-50 text-orange-500' : 'hover:bg-green-50 text-green-500'}`}>
                        {u.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                      </button>
                      {/* DELETE */}
                      <button onClick={() => setDelUser(u)}
                        title="Delete user"
                        className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-400 rounded-lg transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-700">
            <p className="text-xs text-gray-400">Page {page} of {totalPages}</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1}
                className="px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 text-gray-600 dark:text-gray-400">Prev</button>
              <button onClick={() => setPage(p => Math.min(totalPages,p+1))} disabled={page===totalPages}
                className="px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 text-gray-600 dark:text-gray-400">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* ── VIEW USER MODAL ── */}
      <AnimatePresence>
        {viewUser && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div initial={{scale:0.95,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:0.95,opacity:0}}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-700">
                <h3 className="text-base font-bold text-gray-800 dark:text-white">User Details</h3>
                <button onClick={() => setViewUser(null)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-4 h-4" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-700 dark:text-teal-400 text-2xl font-bold">
                    {viewUser.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-800 dark:text-white">{viewUser.name}</p>
                    <p className="text-sm text-gray-400">{viewUser.email}</p>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${ROLE_COLORS[viewUser.role]}`}>
                      {viewUser.role?.charAt(0).toUpperCase() + viewUser.role?.slice(1)}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label:'Status',  value: viewUser.isActive ? 'Active' : 'Inactive' },
                    { label:'Phone',   value: viewUser.phone    || '—' },
                    { label:'Gender',  value: viewUser.gender   || '—' },
                    { label:'Created', value: viewUser.createdAt ? new Date(viewUser.createdAt).toLocaleDateString('en-IN') : '—' },
                    { label:'Blood',   value: viewUser.bloodGroup || '—' },
                    { label:'Role',    value: viewUser.role },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                      <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                      <p className="text-sm font-semibold text-gray-800 dark:text-white capitalize">{value}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-2">
                  <button onClick={() => { setViewUser(null); setEditUser({...viewUser}); }}
                    className="flex-1 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-1.5">
                    <Edit2 className="w-4 h-4" /> Edit User
                  </button>
                  <button onClick={() => setViewUser(null)}
                    className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 text-sm font-semibold py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700">
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── EDIT USER MODAL ── */}
      <AnimatePresence>
        {editUser && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div initial={{scale:0.95,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:0.95,opacity:0}}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-700">
                <h3 className="text-base font-bold text-gray-800 dark:text-white">Edit User</h3>
                <button onClick={() => setEditUser(null)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleUpdate} className="p-5 space-y-3">
                {[
                  { label:'Full Name', key:'name',  type:'text'  },
                  { label:'Phone',     key:'phone', type:'tel'   },
                ].map(({ label, key, type }) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">{label}</label>
                    <input type={type} value={editUser[key] || ''} onChange={e => setEditUser(u => ({...u,[key]:e.target.value}))}
                      className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white dark:bg-gray-700 dark:text-white" />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Role</label>
                  <select value={editUser.role || ''} onChange={e => setEditUser(u => ({...u,role:e.target.value}))}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer bg-white dark:bg-gray-700 dark:text-white">
                    {['admin','doctor','receptionist','patient'].map(r => (
                      <option key={r} value={r}>{r.charAt(0).toUpperCase()+r.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Status</label>
                  <select value={editUser.isActive ? 'active' : 'inactive'} onChange={e => setEditUser(u => ({...u,isActive:e.target.value==='active'}))}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer bg-white dark:bg-gray-700 dark:text-white">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" disabled={saving}
                    className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-60 transition-colors text-sm">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Changes
                  </button>
                  <button type="button" onClick={() => setEditUser(null)}
                    className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 text-sm">
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── CREATE USER MODAL ── */}
      <AnimatePresence>
        {createMod && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div initial={{scale:0.95,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:0.95,opacity:0}}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-700">
                <h3 className="text-base font-bold text-gray-800 dark:text-white">Create New User</h3>
                <button onClick={() => setCreateMod(false)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleCreate} className="p-5 space-y-3">
                {[
                  { label:'Full Name',      key:'name',     type:'text',     required:true  },
                  { label:'Email Address',  key:'email',    type:'email',    required:true  },
                  { label:'Password',       key:'password', type:'password', required:true  },
                  { label:'Phone Number',   key:'phone',    type:'tel',      required:false },
                ].map(({ label, key, type, required }) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      {label} {required && <span className="text-red-500">*</span>}
                    </label>
                    <input type={type} required={required} value={createForm[key]}
                      onChange={e => setCreateForm(f => ({...f,[key]:e.target.value}))}
                      className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white dark:bg-gray-700 dark:text-white" />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Role</label>
                  <select value={createForm.role} onChange={e => setCreateForm(f => ({...f,role:e.target.value}))}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer bg-white dark:bg-gray-700 dark:text-white">
                    {['patient','doctor','receptionist','admin'].map(r => (
                      <option key={r} value={r}>{r.charAt(0).toUpperCase()+r.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" disabled={saving}
                    className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-60 text-sm">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    Create User
                  </button>
                  <button type="button" onClick={() => setCreateMod(false)}
                    className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 text-sm">
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── DELETE CONFIRM MODAL ── */}
      <AnimatePresence>
        {delUser && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div initial={{scale:0.95,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:0.95,opacity:0}}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm max-h-[90vh] overflow-y-auto p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-white">Delete User</h3>
                  <p className="text-xs text-gray-400">This action cannot be undone</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Are you sure you want to delete <span className="font-semibold text-gray-800 dark:text-white">{delUser.name}</span>?
              </p>
              <div className="flex gap-3">
                <button onClick={deleteUser}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors">
                  Delete
                </button>
                <button onClick={() => setDelUser(null)}
                  className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 text-sm">
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// GROUPS TAB
// ─────────────────────────────────────────────────────────────────────────────
function GroupsTab() {
  const [groups,  setGroups]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [form,    setForm]    = useState({ name:'', description:'', policies:'' });
  const [viewGroup, setViewGroup] = useState(null);
  const [editGroup, setEditGroup] = useState(null);
  const [editForm,  setEditForm]  = useState({ name:'', description:'', policies:'' });

  useEffect(() => {
    api.get('/admin/groups').then(({ data }) => setGroups(data.groups || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/admin/groups', { ...form, policies: form.policies ? [form.policies] : [] });
      setGroups(g => [data.group, ...g]);
      setModal(false);
      setForm({ name:'', description:'', policies:'' });
      toast.success('Group created!');
    } catch { toast.error('Failed to create group'); }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this group?')) return;
    try {
      await api.delete(`/admin/groups/${id}`);
      setGroups(g => g.filter(x => x._id !== id));
      toast.success('Group deleted');
    } catch { toast.error('Delete failed'); }
  };

  const openEdit = (g) => {
    setEditGroup(g);
    setEditForm({ name: g.name || '', description: g.description || '', policies: (g.policies || []).join(', ') });
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const policies = editForm.policies.split(',').map(p => p.trim()).filter(Boolean);
      const { data } = await api.put(`/admin/groups/${editGroup._id}`, { name: editForm.name, description: editForm.description, policies });
      setGroups(g => g.map(x => x._id === editGroup._id ? data.group : x));
      setEditGroup(null);
      toast.success('Group updated!');
    } catch { toast.error('Failed to update group'); }
    setSaving(false);
  };

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <div>
            <h2 className="text-base font-bold text-gray-800 dark:text-white">Groups Management</h2>
            <p className="text-xs text-gray-400">{groups.length} groups</p>
          </div>
          <button onClick={() => setModal(true)}
            className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-4 py-2 rounded-lg">
            <Plus className="w-4 h-4" /> Create Group
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-teal-600 text-white text-xs uppercase">
                {['Group Name','Description','Policies','Members','Created','Actions'].map(h => (
                  <th key={h} className="px-5 py-3 text-left font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                <tr><td colSpan={6} className="text-center py-10"><Loader2 className="w-5 h-5 animate-spin mx-auto text-teal-500" /></td></tr>
              ) : groups.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-10 text-sm text-gray-400">No groups found</td></tr>
              ) : groups.map(g => (
                <tr key={g._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 text-sm">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-teal-100 flex items-center justify-center"><Shield className="w-3 h-3 text-teal-600" /></div>
                      <div>
                        <p className="font-semibold text-gray-800 dark:text-white text-xs">{g.name}</p>
                        <p className="text-xs text-gray-400">ID: {g._id?.slice(-8)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-xs text-gray-600 dark:text-gray-400">{g.description || 'No description'}</td>
                  <td className="px-5 py-4">
                    {g.policies?.length > 0
                      ? g.policies.map(p => <span key={p} className="text-xs bg-teal-100 dark:bg-teal-900/30 text-teal-700 px-2 py-0.5 rounded-full mr-1">{p}</span>)
                      : <span className="text-xs text-gray-400">No policies</span>}
                  </td>
                  <td className="px-5 py-4 text-xs text-gray-500">{g.members?.length || 0}</td>
                  <td className="px-5 py-4 text-xs text-gray-400">{g.createdAt ? new Date(g.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                  <td className="px-5 py-4">
                    <div className="flex gap-1.5">
                      <button onClick={() => setViewGroup(g)} className="p-1.5 hover:bg-blue-50 text-blue-400 rounded-lg"><Eye className="w-3.5 h-3.5" /></button>
                      <button onClick={() => openEdit(g)} className="p-1.5 hover:bg-yellow-50 text-yellow-500 rounded-lg"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => handleDelete(g._id)} className="p-1.5 hover:bg-red-50 text-red-400 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Group Modal */}
      <AnimatePresence>
        {modal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div initial={{scale:0.95,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:0.95,opacity:0}}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-gray-800 dark:text-white">Create Group</h3>
                <button onClick={() => setModal(false)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Group Name *</label>
                  <input required value={form.name} onChange={e => setForm(f=>({...f,name:e.target.value}))}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white dark:bg-gray-700 dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Description</label>
                  <textarea rows={2} value={form.description} onChange={e => setForm(f=>({...f,description:e.target.value}))}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none bg-white dark:bg-gray-700 dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Policy</label>
                  <input value={form.policies} onChange={e => setForm(f=>({...f,policies:e.target.value}))} placeholder="e.g. AdminFullAccess"
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white dark:bg-gray-700 dark:text-white" />
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="submit" disabled={saving}
                    className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-60 text-sm">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />} Create Group
                  </button>
                  <button type="button" onClick={() => setModal(false)}
                    className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold py-2.5 rounded-xl text-sm">Cancel</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* View Group Modal */}
      <AnimatePresence>
        {viewGroup && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setViewGroup(null)}>
            <motion.div initial={{scale:0.95,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:0.95,opacity:0}}
              onClick={e => e.stopPropagation()}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center"><Shield className="w-4 h-4 text-teal-600" /></div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-white">{viewGroup.name}</h3>
                </div>
                <button onClick={() => setViewGroup(null)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-4 h-4" /></button>
              </div>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Description</p>
                  <p className="text-gray-700 dark:text-gray-300">{viewGroup.description || 'No description'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Policies</p>
                  {viewGroup.policies?.length > 0
                    ? <div className="flex flex-wrap gap-1.5">{viewGroup.policies.map(p => <span key={p} className="text-xs bg-teal-100 dark:bg-teal-900/30 text-teal-700 px-2 py-0.5 rounded-full">{p}</span>)}</div>
                    : <p className="text-gray-400 text-xs">No policies assigned</p>}
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Members</p>
                  <p className="text-gray-700 dark:text-gray-300">{viewGroup.members?.length || 0} member(s)</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Created</p>
                  <p className="text-gray-700 dark:text-gray-300">{viewGroup.createdAt ? new Date(viewGroup.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' }) : '—'}</p>
                </div>
              </div>
              <button onClick={() => setViewGroup(null)}
                className="w-full mt-5 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold py-2.5 rounded-xl text-sm">Close</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Group Modal */}
      <AnimatePresence>
        {editGroup && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div initial={{scale:0.95,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:0.95,opacity:0}}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-gray-800 dark:text-white">Edit Group</h3>
                <button onClick={() => setEditGroup(null)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleEditSave} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Group Name *</label>
                  <input required value={editForm.name} onChange={e => setEditForm(f=>({...f,name:e.target.value}))}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white dark:bg-gray-700 dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Description</label>
                  <textarea rows={2} value={editForm.description} onChange={e => setEditForm(f=>({...f,description:e.target.value}))}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none bg-white dark:bg-gray-700 dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Policies (comma-separated)</label>
                  <input value={editForm.policies} onChange={e => setEditForm(f=>({...f,policies:e.target.value}))} placeholder="e.g. AdminFullAccess, ViewReports"
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white dark:bg-gray-700 dark:text-white" />
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="submit" disabled={saving}
                    className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-60 text-sm">
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save Changes
                  </button>
                  <button type="button" onClick={() => setEditGroup(null)}
                    className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold py-2.5 rounded-xl text-sm">Cancel</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
function PermissionsTab() {
  const [perms,   setPerms]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [page,    setPage]    = useState(1);
  const [total,   setTotal]   = useState(0);
  const [tPages,  setTPages]  = useState(1);
  const [modal,   setModal]   = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [form,    setForm]    = useState({ name:'', description:'', category:'General' });
  const CATS = ['General','Medical','Finance','Settings','Inventory','Reports','Authentication'];

  useEffect(() => {
    setLoading(true);
    api.get(`/admin/permissions?page=${page}&limit=10`)
      .then(({ data }) => { setPerms(data.permissions||[]); setTotal(data.total||0); setTPages(data.pages||1); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/admin/permissions', form);
      toast.success('Permission created!');
      setModal(false);
      setForm({ name:'', description:'', category:'General' });
      setPerms(p => [data.permission, ...p]);
    } catch { toast.error('Failed'); }
    setSaving(false);
  };

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <div>
            <h2 className="text-base font-bold text-gray-800 dark:text-white">Permissions Management</h2>
            <p className="text-xs text-gray-400">Showing {(page-1)*10+1}–{Math.min(page*10,total)} of {total}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setLoading(true); api.get(`/admin/permissions?page=${page}&limit=10`).then(({data})=>{setPerms(data.permissions||[]);setTotal(data.total||0);setTPages(data.pages||1);}).finally(()=>setLoading(false)); }}
              className="flex items-center gap-1 text-xs border border-gray-200 dark:border-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400">
              <RefreshCw className="w-3 h-3" /> Refresh
            </button>
            <button onClick={() => setModal(true)}
              className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-4 py-2 rounded-lg">
              <Plus className="w-4 h-4" /> Create Permission
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-teal-600 text-white text-xs uppercase">
                {['Permission','Description','Category','Usage','Created'].map(h => (
                  <th key={h} className="px-5 py-3 text-left font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                <tr><td colSpan={5} className="text-center py-10"><Loader2 className="w-5 h-5 animate-spin mx-auto text-teal-500" /></td></tr>
              ) : perms.map((p, i) => (
                <tr key={p._id || i} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 text-sm">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <Key className="w-3.5 h-3.5 text-orange-400" />
                      <span className="font-mono text-xs font-semibold text-gray-800 dark:text-white">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-xs text-gray-600 dark:text-gray-400">{p.description}</td>
                  <td className="px-5 py-3">
                    <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">{p.category}</span>
                  </td>
                  <td className="px-5 py-3 text-xs text-gray-500 dark:text-gray-400">{p.usageCount > 0 ? `Used ${p.usageCount}x` : 'Not used'}</td>
                  <td className="px-5 py-3 text-xs text-gray-400">{p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-gray-100 dark:border-gray-700">
          <p className="text-xs text-gray-400">Page {page} of {tPages} · {total} total</p>
          <div className="flex gap-1">
            <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1}
              className="w-7 h-7 border border-gray-200 dark:border-gray-600 rounded text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40">‹</button>
            {Array.from({length:Math.min(5,tPages)},(_,i)=>i+1).map(p=>(
              <button key={p} onClick={()=>setPage(p)}
                className={`w-7 h-7 border rounded text-xs font-semibold ${page===p?'bg-teal-600 text-white border-teal-600':'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>{p}</button>
            ))}
            {tPages>5&&<span className="text-xs text-gray-400 px-1">...</span>}
            {tPages>5&&<button onClick={()=>setPage(tPages)} className={`w-7 h-7 border rounded text-xs font-semibold ${page===tPages?'bg-teal-600 text-white border-teal-600':'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>{tPages}</button>}
            <button onClick={()=>setPage(p=>Math.min(tPages,p+1))} disabled={page===tPages}
              className="w-7 h-7 border border-gray-200 dark:border-gray-600 rounded text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40">›</button>
          </div>
        </div>
      </div>

      {/* Create Permission Modal */}
      <AnimatePresence>
        {modal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div initial={{scale:0.95,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:0.95,opacity:0}}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-gray-800 dark:text-white">Create Permission</h3>
                <button onClick={() => setModal(false)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Permission Name * <span className="text-gray-400 font-normal">(e.g. users:create)</span></label>
                  <input required value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="resource:action"
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 font-mono bg-white dark:bg-gray-700 dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Description</label>
                  <input value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white dark:bg-gray-700 dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Category</label>
                  <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer bg-white dark:bg-gray-700 dark:text-white">
                    {CATS.map(c=><option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="submit" disabled={saving}
                    className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-60 text-sm">
                    {saving&&<Loader2 className="w-4 h-4 animate-spin"/>} Create
                  </button>
                  <button type="button" onClick={()=>setModal(false)}
                    className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-semibold py-2.5 rounded-xl text-sm">Cancel</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
