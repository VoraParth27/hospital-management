import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, Briefcase, Calendar, DollarSign, Globe, CheckCircle, ArrowLeft, Clock } from 'lucide-react';
import api from '../utils/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function DoctorDetailPage() {
  const { id } = useParams();
  const [doctor,  setDoctor]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('about');

  useEffect(() => {
    api.get(`/doctors/${id}`)
      .then(({ data }) => setDoctor(data.doctor))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="pt-20"><LoadingSpinner /></div>;

  if (!doctor) return (
    <div className="min-h-screen flex items-center justify-center pt-20">
      <div className="text-center">
        <p className="text-xl font-display font-bold text-gray-600">Doctor not found</p>
        <Link to="/doctors" className="btn-primary mt-4 inline-flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Doctors
        </Link>
      </div>
    </div>
  );

  const initials = doctor.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      {/* Back */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 mb-4">
        <Link to="/doctors" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-primary-600 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Doctors
        </Link>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {/* Profile Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-lg overflow-hidden mb-8">
          <div className="h-48 bg-gradient-to-r from-primary-600 to-cyan-500" />
          <div className="px-8 pb-8">
            <div className="flex flex-col sm:flex-row gap-6 -mt-16 items-start">
              {/* Avatar */}
              <div className="w-32 h-32 rounded-2xl border-4 border-white shadow-xl overflow-hidden bg-primary-100 flex items-center justify-center flex-shrink-0">
                {doctor.image ? (
                  <img src={doctor.image} alt={doctor.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-4xl font-display font-bold text-primary-600">{initials}</span>
                )}
              </div>

              <div className="pt-16 sm:pt-20 flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-display font-extrabold text-gray-900">{doctor.name}</h1>
                    <p className="text-primary-600 font-semibold">{doctor.specialty}</p>
                    {doctor.department && <p className="text-gray-500 text-sm">{doctor.department}</p>}
                  </div>
                  <Link to={`/book/${doctor._id}`}
                    className="btn-primary flex items-center gap-2 self-start">
                    <Calendar className="w-4 h-4" /> Book Appointment
                  </Link>
                </div>

                {/* Quick stats */}
                <div className="flex flex-wrap gap-6 mt-5">
                  {[
                    { icon: Star,       value: `${doctor.rating || 0}/5`,      label: 'Rating', color: 'text-yellow-500' },
                    { icon: Briefcase,  value: `${doctor.experience} yrs`,     label: 'Experience', color: 'text-blue-500' },
                    { icon: DollarSign, value: `₹${doctor.fees}`,              label: 'Consultation', color: 'text-green-500' },
                  ].map(({ icon: Icon, value, label, color }) => (
                    <div key={label} className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${color}`} />
                      <div>
                        <p className="text-sm font-bold text-gray-800">{value}</p>
                        <p className="text-xs text-gray-400">{label}</p>
                      </div>
                    </div>
                  ))}
                  {doctor.languages?.length > 0 && (
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-purple-500" />
                      <div>
                        <p className="text-sm font-bold text-gray-800">{doctor.languages.join(', ')}</p>
                        <p className="text-xs text-gray-400">Languages</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 bg-white rounded-2xl p-1.5 shadow-sm border border-gray-100 w-fit">
          {['about', 'availability', 'qualifications'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${
                activeTab === tab ? 'bg-primary-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-50'
              }`}>
              {tab}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">

          {activeTab === 'about' && (
            <div>
              <h2 className="text-xl font-display font-bold text-gray-800 mb-4">About Dr. {doctor.name.split(' ').pop()}</h2>
              <p className="text-gray-600 leading-relaxed">
                {doctor.bio || `Dr. ${doctor.name} is a highly experienced ${doctor.specialty} specialist with over ${doctor.experience} years of practice. They are committed to providing the highest quality of care to every patient.`}
              </p>
            </div>
          )}

          {activeTab === 'availability' && (
            <div>
              <h2 className="text-xl font-display font-bold text-gray-800 mb-6">Weekly Schedule</h2>
              {doctor.availability?.length > 0 ? (
                <div className="space-y-3">
                  {days.map(day => {
                    const slot = doctor.availability.find(a => a.day === day);
                    return (
                      <div key={day} className={`flex items-center justify-between p-4 rounded-xl border ${
                        slot?.isAvailable ? 'border-primary-100 bg-primary-50' : 'border-gray-100 bg-gray-50'
                      }`}>
                        <div className="flex items-center gap-3">
                          <Clock className={`w-4 h-4 ${slot?.isAvailable ? 'text-primary-500' : 'text-gray-400'}`} />
                          <span className={`font-semibold ${slot?.isAvailable ? 'text-gray-800' : 'text-gray-400'}`}>{day}</span>
                        </div>
                        {slot?.isAvailable ? (
                          <span className="text-sm text-primary-700 font-medium bg-primary-100 px-3 py-1 rounded-full">
                            {slot.startTime} – {slot.endTime}
                          </span>
                        ) : (
                          <span className="text-sm text-gray-400">Not Available</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-400">
                  <Clock className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p>Schedule not yet configured. Contact us for availability.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'qualifications' && (
            <div>
              <h2 className="text-xl font-display font-bold text-gray-800 mb-6">Education & Qualifications</h2>
              {doctor.qualifications?.length > 0 ? (
                <ul className="space-y-3">
                  {doctor.qualifications.map((q, i) => (
                    <li key={i} className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                      <CheckCircle className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700 font-medium">{q}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-400 text-center py-8">Qualifications information not available.</p>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
