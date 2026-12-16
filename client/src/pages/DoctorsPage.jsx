import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Filter, Star, Briefcase, Calendar, SlidersHorizontal } from 'lucide-react';
import api from '../utils/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

const specialties = [
  'All', 'Cardiology', 'Neurology', 'General Medicine', 'Pediatrics',
  'Orthopedics', 'Ophthalmology', 'Dermatology', 'Gynecology',
];

const placeholderDoctors = [
  { _id: 'p1', name: 'Dr. Sarah Johnson',  specialty: 'Cardiology',       experience: 12, rating: 4.9, fees: 500, image: '', isAvailable: true },
  { _id: 'p2', name: 'Dr. Michael Chen',   specialty: 'Neurology',        experience: 10, rating: 4.8, fees: 600, image: '', isAvailable: true },
  { _id: 'p3', name: 'Dr. Priya Sharma',   specialty: 'Pediatrics',       experience: 8,  rating: 4.9, fees: 400, image: '', isAvailable: true },
  { _id: 'p4', name: 'Dr. James Wilson',   specialty: 'Orthopedics',      experience: 15, rating: 4.7, fees: 700, image: '', isAvailable: true },
  { _id: 'p5', name: 'Dr. Ananya Gupta',   specialty: 'Dermatology',      experience: 6,  rating: 4.6, fees: 450, image: '', isAvailable: true },
  { _id: 'p6', name: 'Dr. Ravi Patel',     specialty: 'General Medicine', experience: 9,  rating: 4.5, fees: 300, image: '', isAvailable: false },
  { _id: 'p7', name: 'Dr. Lisa Park',      specialty: 'Gynecology',       experience: 11, rating: 4.8, fees: 550, image: '', isAvailable: true },
  { _id: 'p8', name: 'Dr. Arjun Mehta',   specialty: 'Ophthalmology',    experience: 7,  rating: 4.7, fees: 500, image: '', isAvailable: true },
];

export default function DoctorsPage() {
  const [doctors,   setDoctors]   = useState(placeholderDoctors);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [specialty, setSpecialty] = useState('All');
  const [page,      setPage]      = useState(1);
  const [total,     setTotal]     = useState(0);
  const limit = 8;

  useEffect(() => {
    document.title = 'Doctors - KrushnamCare';
    fetchDoctors();
  }, [search, specialty, page]); // eslint-disable-line

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (search)              params.search    = search;
      if (specialty !== 'All') params.specialty = specialty;
      const { data } = await api.get('/doctors', { params });
      if (data.doctors?.length > 0) {
        setDoctors(data.doctors);
        setTotal(data.total);
      }
    } catch {
      // Keep placeholder data
    } finally {
      setLoading(false);
    }
  };

  const filtered = doctors.filter(d => {
    const matchSearch    = !search    || d.name.toLowerCase().includes(search.toLowerCase());
    const matchSpecialty = specialty === 'All' || d.specialty === specialty;
    return matchSearch && matchSpecialty;
  });

  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-cyan-500 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-display font-extrabold text-white mb-4">
            Our Medical Experts
          </h1>
          <p className="text-primary-100 text-lg max-w-xl mx-auto">
            Browse our team of certified specialists and book your appointment today.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Search & Filter bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-8 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search doctor by name..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="input-field pl-10 py-2.5"
            />
          </div>
          <div className="relative">
            <SlidersHorizontal className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={specialty}
              onChange={e => { setSpecialty(e.target.value); setPage(1); }}
              className="input-field pl-10 py-2.5 pr-8 cursor-pointer min-w-[180px]"
            >
              {specialties.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {/* Specialty pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {specialties.map(s => (
            <button key={s}
              onClick={() => { setSpecialty(s); setPage(1); }}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                specialty === s
                  ? 'bg-primary-600 text-white shadow-md'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-primary-300 hover:text-primary-600'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Results count */}
        <p className="text-sm text-gray-500 mb-6">
          Showing <span className="font-semibold text-gray-800">{filtered.length}</span> doctors
          {specialty !== 'All' ? ` in ${specialty}` : ''}
        </p>

        {/* Doctor Grid */}
        {loading ? (
          <LoadingSpinner />
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 text-gray-400">
            <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">No doctors found</p>
            <p className="text-sm">Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((doctor, i) => (
              <DoctorCard key={doctor._id} doctor={doctor} index={i} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {total > limit && (
          <div className="flex justify-center items-center gap-2 mt-10">
            {Array.from({ length: Math.ceil(total / limit) }).map((_, i) => (
              <button key={i}
                onClick={() => setPage(i + 1)}
                className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                  page === i + 1
                    ? 'bg-primary-600 text-white shadow-md'
                    : 'bg-white border border-gray-200 text-gray-600 hover:border-primary-300'
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function DoctorCard({ doctor, index }) {
  const initials = doctor.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="card group overflow-hidden"
    >
      {/* Image */}
      <div className="h-52 bg-gradient-to-br from-primary-100 to-cyan-100 flex items-center justify-center relative overflow-hidden">
        {doctor.image ? (
          <img src={doctor.image} alt={doctor.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-20 h-20 rounded-full bg-primary-600 flex items-center justify-center text-white text-2xl font-display font-bold shadow-lg">
            {initials}
          </div>
        )}
        <div className={`absolute top-3 right-3 text-xs font-bold px-2.5 py-1 rounded-full ${
          doctor.isAvailable
            ? 'bg-green-100 text-green-700'
            : 'bg-gray-100 text-gray-500'
        }`}>
          {doctor.isAvailable ? '● Available' : '● Unavailable'}
        </div>
      </div>

      <div className="p-5">
        <h3 className="font-display font-bold text-gray-800">{doctor.name}</h3>
        <p className="text-primary-600 text-sm font-semibold mb-3">{doctor.specialty}</p>

        <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
          <div className="flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5" />
            <span>{doctor.experience} yrs</span>
          </div>
          <div className="flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
            <span className="font-semibold text-gray-700">{doctor.rating}</span>
          </div>
          <div className="font-semibold text-gray-700">
            ₹{doctor.fees}
          </div>
        </div>

        <div className="flex gap-2">
          <Link to={`/doctors/${doctor._id}`}
            className="flex-1 text-center border border-primary-200 text-primary-600 hover:bg-primary-50 py-2 rounded-lg text-sm font-semibold transition-colors">
            Profile
          </Link>
          <Link to={`/book/${doctor._id}`}
            className="flex-1 btn-primary text-center text-sm py-2 flex items-center justify-center gap-1">
            <Calendar className="w-3.5 h-3.5" /> Book
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
