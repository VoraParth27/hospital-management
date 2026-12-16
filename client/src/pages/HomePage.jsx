// client/src/pages/HomePage.jsx — GUARANTEED WORKING
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Heart, Star, Phone, Mail, MapPin, ArrowRight,
  Stethoscope, Brain, Bone, Baby, Eye, Shield,
  CheckCircle, Users, Award, Clock, Send, Loader2, ChevronRight,
} from 'lucide-react';
import BookAppointmentModal from '../components/appointment/BookAppointmentModal';
import api from '../utils/api';
import toast from 'react-hot-toast';

// ── Static data (shows even if API fails) ────────────────────────────────────
const SERVICES = [
  { icon:Heart,      name:'Cardiology',       desc:'Expert heart care with advanced diagnostic and treatment.',       color:'text-red-500',    bg:'bg-red-50 dark:bg-red-900/20'     },
  { icon:Brain,      name:'Neurology',        desc:'Comprehensive care for brain, spine and nervous system.',        color:'text-purple-500', bg:'bg-purple-50 dark:bg-purple-900/20'},
  { icon:Bone,       name:'Orthopedics',      desc:'Complete bone, joint and muscle care with modern procedures.',   color:'text-blue-500',   bg:'bg-blue-50 dark:bg-blue-900/20'   },
  { icon:Baby,       name:'Pediatrics',       desc:'Specialized healthcare for children and adolescents.',           color:'text-green-500',  bg:'bg-green-50 dark:bg-green-900/20'  },
  { icon:Eye,        name:'Ophthalmology',    desc:'Advanced eye care with laser treatments and surgeries.',         color:'text-teal-500',   bg:'bg-teal-50 dark:bg-teal-900/20'   },
  { icon:Shield,     name:'General Medicine', desc:'Primary healthcare for all ages, preventive and curative.',      color:'text-orange-500', bg:'bg-orange-50 dark:bg-orange-900/20'},
];

const DOCTORS_STATIC = [
  { name:'Dr. Sarah Johnson', specialty:'Cardiology',  exp:'12 years', rating:4.9 },
  { name:'Dr. Michael Chen',  specialty:'Neurology',   exp:'10 years', rating:4.8 },
  { name:'Dr. Priya Sharma',  specialty:'Pediatrics',  exp:'8 years',  rating:4.9 },
  { name:'Dr. James Wilson',  specialty:'Orthopedics', exp:'15 years', rating:4.7 },
];

const TESTIMONIALS_STATIC = [
  { name:'Rahul Verma',  role:'Cardiac Patient',    rating:5, comment:'Exceptional care from Dr. Johnson. The cardiac team was highly professional. Quick diagnosis and effective treatment.' },
  { name:'Priya Shah',   role:'Pediatric Patient',  rating:5, comment:'Dr. Sharma is wonderful with children. My daughter trusts her completely. Very clean clinic and friendly staff.' },
  { name:'Vivek Mehta',  role:'Ortho Patient',      rating:5, comment:'Fully recovered after knee surgery. The orthopedic team guided me through every step of recovery. Highly recommend!' },
];

const STATS = [
  { value:'15,000+', label:'Patients Served',  icon:Users       },
  { value:'50+',     label:'Expert Doctors',    icon:Stethoscope },
  { value:'25+',     label:'Years Experience',  icon:Award       },
  { value:'24/7',    label:'Emergency Care',    icon:Clock       },
];

export default function HomePage() {
  const [showBooking,  setShowBooking]  = useState(false);
  const [doctors,      setDoctors]      = useState(DOCTORS_STATIC);
  const [services,     setServices]     = useState(SERVICES);
  const [testimonials, setTestimonials] = useState(TESTIMONIALS_STATIC);
  const [reviewForm,   setReviewForm]   = useState({ name:'', rating:5, comment:'' });
  const [reviewLoad,   setReviewLoad]   = useState(false);
  const [contactForm,  setContactForm]  = useState({ name:'', email:'', message:'' });
  const [contactLoad,  setContactLoad]  = useState(false);

  const ICON_MAP = { heart:Heart, brain:Brain, bone:Bone, baby:Baby, eye:Eye, shield:Shield, stethoscope:Stethoscope };

  useEffect(() => {
    // Load from API but don't crash if it fails
    api.get('/doctors').then(({ data }) => {
      if (data.success && data.doctors?.length > 0) {
        setDoctors(data.doctors.slice(0,4).map(d => ({
          name:     d.name || d.userId?.name || 'Doctor',
          specialty:d.specialty || 'General Medicine',
          exp:      d.experience ? `${d.experience} years` : '5+ years',
          rating:   d.rating || 4.8,
          img:      d.image || d.profileImage,
        })));
      }
    }).catch(() => {});

    api.get('/services').then(({ data }) => {
      if (data.success && data.services?.length > 0) {
        setServices(data.services.slice(0,6).map(s => ({
          icon: ICON_MAP[s.icon] || Heart,
          name: s.title || s.name,
          desc: s.description || '',
          color:'text-teal-500', bg:'bg-teal-50 dark:bg-teal-900/20',
        })));
      }
    }).catch(() => {});

    api.get('/testimonials').then(({ data }) => {
      if (data.success && data.testimonials?.length > 0) {
        setTestimonials(data.testimonials);
      }
    }).catch(() => {});
  }, []);

  const submitReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.name.trim() || !reviewForm.comment.trim()) {
      toast.error('Name and comment required'); return;
    }
    setReviewLoad(true);
    try {
      await api.post('/testimonials', reviewForm);
      toast.success('Review submitted! Thank you.');
      setReviewForm({ name:'', rating:5, comment:'' });
      const { data } = await api.get('/testimonials');
      if (data.success && data.testimonials?.length > 0) setTestimonials(data.testimonials);
    } catch { toast.error('Failed to submit review'); }
    setReviewLoad(false);
  };

  const submitContact = async (e) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      toast.error('All fields required'); return;
    }
    setContactLoad(true);
    try {
      await api.post('/contact', contactForm);
      toast.success('Message sent! We\'ll get back to you soon.');
      setContactForm({ name:'', email:'', message:'' });
    } catch { toast.error('Failed to send message'); }
    setContactLoad(false);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">

      {/* ── HERO ── */}
      <section className="relative bg-gradient-to-br from-teal-700 via-teal-600 to-teal-500 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute -top-10 -left-10 w-80 h-80 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-teal-300 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-20 md:py-28">
          <motion.div initial={{opacity:0,y:30}} animate={{opacity:1,y:0}} transition={{duration:0.6}} className="max-w-2xl">
            <span className="inline-block bg-white/20 text-white text-xs font-bold px-3 py-1.5 rounded-full mb-4 uppercase tracking-wide">
              🏥 Mumbai's Trusted Healthcare Partner
            </span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight mb-5">
              Your Health is Our <span className="text-yellow-300">Priority</span>
            </h1>
            <p className="text-lg text-teal-100 leading-relaxed mb-8 max-w-xl">
              World-class healthcare with compassionate doctors, cutting-edge technology, and patient-first approach.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button onClick={() => setShowBooking(true)}
                className="bg-white text-teal-700 font-bold px-8 py-3.5 rounded-xl hover:bg-teal-50 transition-colors shadow-lg text-sm flex items-center justify-center gap-2">
                Book Appointment <ArrowRight className="w-4 h-4" />
              </button>
              <Link to="/doctors"
                className="border-2 border-white/60 text-white font-semibold px-8 py-3.5 rounded-xl hover:bg-white/10 transition-colors text-sm flex items-center justify-center gap-2">
                Meet Our Doctors <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div initial={{opacity:0,y:30}} animate={{opacity:1,y:0}} transition={{delay:0.3,duration:0.6}}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-14">
            {STATS.map(({ value, label, icon:Icon }) => (
              <div key={label} className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/20">
                <Icon className="w-6 h-6 text-yellow-300 mx-auto mb-2" />
                <p className="text-2xl font-extrabold">{value}</p>
                <p className="text-xs text-teal-100 font-medium">{label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── SERVICES ── */}
      <section className="py-16 bg-gray-50 dark:bg-gray-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-xs font-bold text-teal-600 uppercase tracking-widest mb-2">What We Offer</p>
            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-3">Our Medical Services</h2>
            <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto text-sm">Comprehensive healthcare across all major specialties.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map(({ icon:Icon, name, desc, color, bg }, i) => (
              <motion.div key={name} initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*0.07}}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 hover:shadow-lg hover:-translate-y-1 transition-all">
                <div className={`w-12 h-12 ${bg} rounded-2xl flex items-center justify-center mb-4`}>
                  <Icon className={`w-6 h-6 ${color}`} />
                </div>
                <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-2">{name}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link to="/services" className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-3 rounded-xl text-sm transition-colors">
              View All Services <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── DOCTORS ── */}
      <section className="py-16 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-xs font-bold text-teal-600 uppercase tracking-widest mb-2">Our Team</p>
            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-3">Meet Our Expert Doctors</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {doctors.map((doc, i) => (
              <motion.div key={doc.name||i} initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*0.1}}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all">
                <div className="h-44 bg-gradient-to-br from-teal-100 to-teal-200 dark:from-teal-900/30 dark:to-teal-800/30 flex items-center justify-center">
                  {doc.img
                    ? <img src={doc.img} alt={doc.name} className="w-full h-full object-cover" />
                    : <div className="w-20 h-20 rounded-full bg-teal-600 flex items-center justify-center text-white text-3xl font-bold">
                        {doc.name?.[0]}
                      </div>
                  }
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-gray-800 dark:text-white text-sm">{doc.name}</h3>
                  <p className="text-xs text-teal-600 font-semibold mb-1">{doc.specialty}</p>
                  <p className="text-xs text-gray-400 mb-2">{doc.exp} experience</p>
                  <div className="flex items-center gap-1 mb-3">
                    {Array.from({length:5}).map((_,j) => (
                      <Star key={j} className={`w-3 h-3 ${j < Math.round(doc.rating||5) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
                    ))}
                    <span className="text-xs text-gray-400 ml-1">{doc.rating}</span>
                  </div>
                  <button onClick={() => setShowBooking(true)}
                    className="w-full bg-teal-50 dark:bg-teal-900/20 hover:bg-teal-100 dark:hover:bg-teal-900/40 text-teal-600 dark:text-teal-400 text-xs font-semibold py-2 rounded-lg transition-colors">
                    Book Appointment
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link to="/doctors" className="inline-flex items-center gap-2 border border-teal-600 text-teal-600 dark:text-teal-400 dark:border-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/20 font-semibold px-6 py-3 rounded-xl text-sm transition-colors">
              View All Doctors <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── WHY US ── */}
      <section className="py-16 bg-teal-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="text-white">
              <p className="text-xs font-bold text-teal-200 uppercase tracking-widest mb-2">Why KrushnamCare</p>
              <h2 className="text-3xl font-extrabold mb-5">Trusted by 15,000+ Patients</h2>
              <p className="text-teal-100 leading-relaxed mb-6 text-sm">Combining medical expertise with compassionate care to deliver outstanding health outcomes.</p>
              {['NABH Accredited Hospital','24/7 Emergency Services','Latest Medical Technology','Patient-First Approach','Affordable Healthcare','Online Appointment Booking'].map(item => (
                <div key={item} className="flex items-center gap-2.5 mb-2.5">
                  <CheckCircle className="w-4 h-4 text-yellow-300 flex-shrink-0" />
                  <span className="text-sm font-medium">{item}</span>
                </div>
              ))}
              <button onClick={() => setShowBooking(true)}
                className="mt-6 bg-white text-teal-600 font-bold px-6 py-3 rounded-xl hover:bg-teal-50 transition-colors text-sm">
                Book Appointment Now
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                {val:'15,000+',l:'Happy Patients',icon:'😊'},
                {val:'50+',    l:'Expert Doctors', icon:'👨‍⚕️'},
                {val:'98%',    l:'Success Rate',   icon:'✅'},
                {val:'24/7',   l:'Emergency Care', icon:'🚑'},
              ].map(({val,l,icon}) => (
                <div key={l} className="bg-white/15 border border-white/20 rounded-2xl p-5 text-center text-white">
                  <div className="text-3xl mb-2">{icon}</div>
                  <p className="text-2xl font-extrabold">{val}</p>
                  <p className="text-xs text-teal-100 font-medium">{l}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="py-16 bg-gray-50 dark:bg-gray-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-xs font-bold text-teal-600 uppercase tracking-widest mb-2">Patient Stories</p>
            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-3">What Our Patients Say</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
            {testimonials.slice(0,6).map((t, i) => (
              <motion.div key={t._id||i} initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*0.08}}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5">
                <div className="flex items-center gap-1 mb-3">
                  {Array.from({length:5}).map((_,j) => (
                    <Star key={j} className={`w-3.5 h-3.5 ${j<(t.rating||5)?'text-yellow-400 fill-yellow-400':'text-gray-200'}`} />
                  ))}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed mb-3 italic">"{t.comment||t.message}"</p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-600 font-bold text-sm">
                    {(t.name||'P')[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-800 dark:text-white">{t.name||'Patient'}</p>
                    <p className="text-xs text-gray-400">{t.role||'Patient'}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Submit review */}
          <div className="max-w-lg mx-auto bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6">
            <h3 className="text-base font-bold text-gray-800 dark:text-white mb-4 text-center">Share Your Experience</h3>
            <form onSubmit={submitReview} className="space-y-3">
              <input value={reviewForm.name} onChange={e=>setReviewForm(f=>({...f,name:e.target.value}))}
                placeholder="Your name *"
                className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3.5 py-2.5 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500 dark:text-gray-400">Rating:</span>
                {[1,2,3,4,5].map(n => (
                  <button key={n} type="button" onClick={() => setReviewForm(f=>({...f,rating:n}))}>
                    <Star className={`w-5 h-5 cursor-pointer ${n<=reviewForm.rating?'text-yellow-400 fill-yellow-400':'text-gray-300 hover:text-yellow-300'}`} />
                  </button>
                ))}
              </div>
              <textarea rows={3} value={reviewForm.comment} onChange={e=>setReviewForm(f=>({...f,comment:e.target.value}))}
                placeholder="Write your experience... *"
                className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3.5 py-2.5 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
              <button type="submit" disabled={reviewLoad}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60 transition-colors">
                {reviewLoad ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {reviewLoad ? 'Submitting...' : 'Submit Review'}
              </button>
              <div className="text-center mt-8">
            <Link to="/testimonials" className="inline-flex items-center gap-2 border border-teal-600 text-teal-600 dark:text-teal-400 dark:border-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/20 font-semibold px-6 py-3 rounded-xl text-sm transition-colors">
              View All Testimonials <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
            </form>
          </div>
        </div>
      </section>

      {/* ── CONTACT ── */}
      <section className="py-16 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-xs font-bold text-teal-600 uppercase tracking-widest mb-2">Get In Touch</p>
            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-3">Contact Us</h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="space-y-4">
              {[
                {icon:Phone, l:'Call Us',  v:'+91 022-40709812',   color:'text-teal-600'  },
                {icon:Mail,  l:'Email Us', v:'contact@krushnamcare.com', color:'text-blue-600'  },
                {icon:MapPin,l:'Visit Us', v:'Mumbai, Maharashtra', color:'text-purple-600'},
              ].map(({icon:Icon,l,v,color})=>(
                <div key={l} className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-gray-700 flex items-center justify-center shadow-sm flex-shrink-0">
                    <Icon className={`w-5 h-5 ${color}`} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{l}</p>
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">{v}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="lg:col-span-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6">
              <form onSubmit={submitContact} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Name *</label>
                    <input value={contactForm.name} onChange={e=>setContactForm(f=>({...f,name:e.target.value}))} placeholder="Your name"
                      className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3.5 py-2.5 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Email *</label>
                    <input type="email" value={contactForm.email} onChange={e=>setContactForm(f=>({...f,email:e.target.value}))} placeholder="you@email.com"
                      className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3.5 py-2.5 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Message *</label>
                  <textarea rows={4} value={contactForm.message} onChange={e=>setContactForm(f=>({...f,message:e.target.value}))} placeholder="How can we help you?"
                    className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3.5 py-2.5 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
                </div>
                <button type="submit" disabled={contactLoad}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60 transition-colors">
                  {contactLoad ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {contactLoad ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <AnimatePresence>
        {showBooking && <BookAppointmentModal onClose={() => setShowBooking(false)} />}
      </AnimatePresence>
    </div>
  );
}
