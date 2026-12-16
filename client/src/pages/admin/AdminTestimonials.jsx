import { useState, useEffect } from 'react';
import { Star, CheckCircle, Trash2, Loader2 } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function AdminTestimonials() {
  const [testimonials, setTestimonials] = useState([]);
  const [loading,      setLoading]      = useState(true);

  useEffect(() => {
    api.get('/testimonials/all').then(({ data }) => setTestimonials(data.testimonials || []))
      .catch(() => toast.error('Failed to load testimonials'))
      .finally(() => setLoading(false));
  }, []);

  const toggleApproval = async (id, current) => {
    try {
      await api.put(`/testimonials/${id}`, { isApproved: !current });
      setTestimonials(ts => ts.map(t => t._id === id ? { ...t, isApproved: !current } : t));
      toast.success(!current ? 'Testimonial approved' : 'Testimonial unapproved');
    } catch { toast.error('Update failed'); }
  };

  const deleteT = async (id) => {
    if (!confirm('Delete this testimonial?')) return;
    try {
      await api.delete(`/testimonials/${id}`);
      setTestimonials(ts => ts.filter(t => t._id !== id));
      toast.success('Deleted');
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">Testimonials</h1>
        <p className="text-gray-500 text-sm mt-0.5 dark:text-gray-400">{testimonials.length} testimonials · {testimonials.filter(t => t.isApproved).length} approved</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>
      ) : testimonials.length === 0 ? (
        <div className="text-center py-16 text-gray-400">No testimonials yet</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {testimonials.map(t => (
            <div key={t._id} className={`bg-white rounded-2xl p-6 shadow-sm border-2 transition-all dark:bg-gray-800 ${t.isApproved ? 'border-green-200' : 'border-gray-100'}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-display font-bold text-gray-800 dark:text-white">{t.name}</p>
                  <p className="text-xs text-gray-400">{t.role || 'Patient'}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => toggleApproval(t._id, t.isApproved)}
                    className={`p-1.5 rounded-lg transition-colors ${t.isApproved ? 'bg-green-100 text-green-600 hover:bg-green-200' : 'bg-gray-100 text-gray-400 hover:bg-green-50 hover:text-green-500'}`}
                    title={t.isApproved ? 'Unapprove' : 'Approve'}>
                    <CheckCircle className="w-4 h-4" />
                  </button>
                  <button onClick={() => deleteT(t._id)}
                    className="p-1.5 bg-gray-100 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-lg transition-colors dark:bg-gray-700">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-0.5 mb-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`w-3.5 h-3.5 ${i < t.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`} />
                ))}
              </div>
              <p className="text-sm text-gray-600 leading-relaxed italic dark:text-gray-300">"{t.comment || t.review}"</p>
              {t.isApproved && (
                <p className="text-xs text-green-600 font-semibold mt-3 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> Published
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
