import { useState } from 'react';
import { Star, Send, CheckCircle, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function PatientReview() {
  const { user } = useAuth();
  const [rating,  setRating]  = useState(5);
  const [hover,   setHover]   = useState(0);
  const [review,  setReview]  = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    if (!review.trim()) { toast.error('Please write a review'); return; }
    if (review.trim().length < 20) { toast.error('Review must be at least 20 characters'); return; }

    setSubmitting(true);
    try {
      await api.post('/testimonials', {
        name:   user?.name,
        role:   'Patient',
        rating,
        review: review.trim(),
        image:  user?.profileImage || '',
      });
      setSubmitted(true);
      toast.success('Review submitted! It will appear after approval.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <motion.div initial={{ scale:0.8,opacity:0 }} animate={{ scale:1,opacity:1 }}
          className="bg-white rounded-3xl shadow-sm border border-gray-100 p-10">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-xl font-display font-bold text-gray-800 mb-2">Thank you for your review!</h2>
          <p className="text-gray-500 text-sm mb-6">
            Your testimonial has been submitted and is pending approval from our team. It will appear on the website shortly.
          </p>
          <button onClick={() => { setSubmitted(false); setReview(''); setRating(5); }}
            className="btn-outline text-sm">Write Another Review</button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-display font-extrabold text-gray-900">Write a Review</h1>
        <p className="text-gray-500 text-sm">Share your experience to help other patients</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        {/* User info display */}
        <div className="flex items-center gap-3 mb-8 pb-6 border-b border-gray-100">
          <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-lg">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-gray-800">{user?.name}</p>
            <p className="text-sm text-gray-400">Submitting as Patient</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Star rating */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Your Rating <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              {[1,2,3,4,5].map(star => (
                <button
                  key={star} type="button"
                  onMouseEnter={() => setHover(star)}
                  onMouseLeave={() => setHover(0)}
                  onClick={() => setRating(star)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-9 h-9 transition-colors ${
                      star <= (hover || rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-sm text-gray-500 font-medium">
                {['','Poor','Fair','Good','Very Good','Excellent'][hover || rating]}
              </span>
            </div>
          </div>

          {/* Review text */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Your Experience <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={6}
              value={review}
              onChange={e => setReview(e.target.value)}
              placeholder="Tell us about your experience with KrushnamCare. How was the doctor, staff, and overall service? (minimum 20 characters)"
              className="input-field resize-none"
              required
            />
            <p className={`text-xs mt-1 ${review.length < 20 ? 'text-gray-400' : 'text-green-500'}`}>
              {review.length} characters {review.length < 20 ? `(${20 - review.length} more needed)` : '✓'}
            </p>
          </div>

          {/* Preview */}
          {review.length >= 20 && (
            <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:'auto' }}
              className="bg-primary-50 border border-primary-100 rounded-2xl p-5">
              <p className="text-xs font-bold text-primary-600 uppercase tracking-wide mb-3">Preview</p>
              <div className="flex items-center gap-1.5 mb-2">
                {Array.from({length:5}).map((_,i) => (
                  <Star key={i} className={`w-4 h-4 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`} />
                ))}
              </div>
              <p className="text-gray-700 text-sm italic">"{review}"</p>
              <p className="text-xs text-gray-400 mt-2">— {user?.name}, Patient</p>
            </motion.div>
          )}

          <button type="submit" disabled={submitting || review.length < 20}
            className="w-full btn-primary flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>

          <p className="text-xs text-gray-400 text-center">
            Reviews are moderated before being published on the website.
          </p>
        </form>
      </div>
    </div>
  );
}
