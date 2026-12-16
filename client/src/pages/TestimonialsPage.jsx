import { useEffect, useState } from 'react';
import { Star, ArrowLeft, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../utils/api';

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTestimonials();
  }, []);

  const loadTestimonials = async () => {
    try {
      const { data } = await api.get('/testimonials');

      if (data.success && data.testimonials) {
        setTestimonials(data.testimonials);
      }
    } catch (error) {
      console.error('Failed to load testimonials:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pt-20">

      {/* HERO */}
      <div className="bg-gradient-to-r from-primary-600 to-cyan-500 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-display font-extrabold text-white mb-4">
            What Our Patients Say
          </h1>
          <p className="text-primary-100 text-lg max-w-xl mx-auto">
            Read real experiences from patients who trusted KrushnamCare for their healthcare needs.
          </p>
        </div>
      </div>

      {/* TESTIMONIALS */}
      <section className="py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">

          <div className="text-center mb-12">
            <p className="text-xs font-bold text-teal-600 uppercase tracking-widest mb-2">
              Patient Reviews
            </p>

            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white">
              Trusted by Our Patients
            </h2>

            <p className="mt-3 text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
              Your feedback helps us continue providing better healthcare
              services.
            </p>
          </div>

          {/* LOADING */}
          {loading && (
            <div className="flex justify-center py-16">
              <div className="w-10 h-10 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
            </div>
          )}

          {/* EMPTY */}
          {!loading && testimonials.length === 0 && (
            <div className="text-center py-16">
              <MessageSquare className="w-12 h-12 mx-auto text-gray-300 mb-4" />

              <h3 className="text-lg font-bold text-gray-700 dark:text-white">
                No Testimonials Yet
              </h3>

              <p className="text-sm text-gray-500 mt-2">
                Be the first patient to share your experience.
              </p>

              <Link
                to="/"
                className="inline-flex items-center gap-2 mt-6 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
              >
                Go Back Home
              </Link>
            </div>
          )}

          {/* TESTIMONIAL CARDS */}
          {!loading && testimonials.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

              {testimonials.map((testimonial, index) => (
                <motion.div
                  key={testimonial._id || index}
                  initial={{ opacity: 0, y: 25 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: index * 0.08
                  }}
                  className="group bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 hover:shadow-xl hover:-translate-y-1 transition-all"
                >

                  {/* STARS */}
                  <div className="flex items-center gap-1 mb-5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-5 h-5 ${
                          i < (testimonial.rating || 5)
                            ? 'text-yellow-400 fill-yellow-400'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>

                  {/* QUOTE */}
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-sm italic min-h-[100px]">
                    "{testimonial.comment || testimonial.message}"
                  </p>

                  {/* USER */}
                  <div className="flex items-center gap-3 mt-6 pt-5 border-t border-gray-100 dark:border-gray-700">

                    <div className="w-11 h-11 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-600 dark:text-teal-400 font-bold">
                      {(testimonial.name || 'P')[0].toUpperCase()}
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-gray-800 dark:text-white">
                        {testimonial.name || 'Patient'}
                      </h3>

                      <p className="text-xs text-gray-400">
                        {testimonial.role || 'Patient'}
                      </p>
                    </div>

                  </div>

                </motion.div>
              ))}

            </div>
          )}

        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="py-16 bg-teal-600">
        <div className="max-w-4xl mx-auto px-4 text-center text-white">

          <h2 className="text-3xl font-extrabold mb-4">
            Have You Visited KrushnamCare?
          </h2>

          <p className="text-teal-100 mb-7">
            We would love to hear about your experience.
          </p>

          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-white text-teal-600 font-bold px-7 py-3.5 rounded-xl hover:bg-teal-50 transition-colors"
          >
            Share Your Experience
          </Link>

        </div>
      </section>

    </div>
  );
}