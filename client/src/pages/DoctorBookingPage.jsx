// client/src/pages/DoctorBookingPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Star, Briefcase } from 'lucide-react';
import api from '../utils/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import BookAppointmentModal from '../components/appointment/BookAppointmentModal';

export default function DoctorBookingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor,  setDoctor]  = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Book Appointment - KrushnamCare';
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

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-16">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <Link to={`/doctors/${doctor._id}`}
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-primary-600 transition-colors mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Profile
        </Link>

        {/* Doctor summary card behind the modal */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl overflow-hidden bg-primary-100 flex items-center justify-center flex-shrink-0">
            {doctor.image ? (
              <img src={doctor.image} alt={doctor.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-xl font-display font-bold text-primary-600">{initials}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-gray-900 truncate">{doctor.name}</h1>
            <p className="text-primary-600 text-sm font-semibold">{doctor.specialty}</p>
            <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
              <span className="flex items-center gap-1"><Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />{doctor.rating || 0}</span>
              <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" />{doctor.experience} yrs</span>
              <span className="font-semibold text-gray-700">₹{doctor.fees}</span>
            </div>
          </div>
        </div>
      </div>

      {/* The booking form opens as a modal pre-filled for this doctor.
          Closing it returns to the doctor's profile rather than leaving
          a blank page behind. */}
      <BookAppointmentModal
        presetDoctor={{ id: doctor._id, name: doctor.name, department: doctor.department || doctor.specialty }}
        onClose={() => navigate(`/doctors/${doctor._id}`)}
      />
    </div>
  );
}
