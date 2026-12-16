import { useState, useEffect } from 'react';
import { Mail, MailOpen, Trash2, Loader2 } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function AdminMessages() {
  const [contacts, setContacts] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get('/contact').then(({ data }) => setContacts(data.contacts || []))
      .catch(() => toast.error('Failed to load messages'))
      .finally(() => setLoading(false));
  }, []);

  const markRead = async (id) => {
    try {
      await api.put(`/contact/${id}`, { isRead: true });
      setContacts(cs => cs.map(c => c._id === id ? { ...c, isRead: true } : c));
    } catch { toast.error('Could not mark as read'); }
  };

  const deleteMsg = async (id) => {
    if (!confirm('Delete this message?')) return;
    try {
      await api.delete(`/contact/${id}`);
      setContacts(cs => cs.filter(c => c._id !== id));
      if (selected?._id === id) setSelected(null);
      toast.success('Message deleted');
    } catch { toast.error('Delete failed'); }
  };

  const openMsg = (c) => {
    setSelected(c);
    if (!c.isRead) markRead(c._id);
  };

  const unread = contacts.filter(c => !c.isRead).length;

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">Messages</h1>
        <p className="text-gray-500 text-sm mt-0.5 dark:text-gray-400">{contacts.length} messages · {unread} unread</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* List */}
        <div className="lg:col-span-1 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden dark:bg-gray-800 dark:border-gray-700">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
            </div>
          ) : contacts.length === 0 ? (
            <p className="text-center py-12 text-gray-400">No messages yet</p>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-gray-700">
              {contacts.map(c => (
                <button key={c._id} onClick={() => openMsg(c)}
                  className={`w-full text-left px-4 py-4 hover:bg-gray-50 transition-colors dark:hover:bg-gray-700 ${selected?._id === c._id ? 'bg-teal-50' : ''}`}>
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${c.isRead ? 'bg-gray-100 text-gray-500' : 'bg-teal-100 text-teal-600'}`}>
                      {c.isRead ? <MailOpen className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm truncate ${c.isRead ? 'font-medium text-gray-700' : 'font-bold text-gray-900'}`}>{c.name}</p>
                        {!c.isRead && <span className="w-2 h-2 rounded-full bg-teal-600 flex-shrink-0" />}
                      </div>
                      <p className="text-xs text-gray-400 truncate">{c.subject || (c.message || '').slice(0, 40)}</p>
                      <p className="text-xs text-gray-300 mt-1">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short' }) : ''}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Detail */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 dark:bg-gray-800 dark:border-gray-700">
          {selected ? (
            <div>
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h3 className="font-display font-bold text-gray-800 text-lg dark:text-white">{selected.subject || 'No subject'}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">From: <span className="font-medium">{selected.name}</span> · {selected.email}</p>
                  {selected.phone && <p className="text-sm text-gray-400">Phone: {selected.phone}</p>}
                </div>
                <button onClick={() => deleteMsg(selected._id)} className="p-2 hover:bg-red-50 text-red-500 rounded-xl transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-gray-50 rounded-2xl p-5 text-gray-700 leading-relaxed whitespace-pre-wrap text-sm dark:bg-gray-700/50 dark:text-gray-200">
                {selected.message}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-48 text-gray-300">
              <Mail className="w-10 h-10 mb-2" />
              <p>Select a message to view</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
