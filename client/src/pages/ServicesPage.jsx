// ServicesPage.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, Brain, Stethoscope, Baby, Bone, Eye, Smile, Activity, CheckCircle, ArrowRight } from 'lucide-react';
import api from '../utils/api';


const iconMap = { heart: Heart, brain: Brain, stethoscope: Stethoscope, baby: Baby, bone: Bone, eye: Eye, smile: Smile, activity: Activity };

const defaultServices = [
  { _id:'s1', icon:'heart',       title:'Cardiology',       description:'Advanced heart care with state-of-the-art diagnostics.', features:['ECG & Echo','Heart Surgery','Cardiac Rehab','Pacemakers'] },
  { _id:'s2', icon:'brain',       title:'Neurology',        description:'Expert neurological care for brain and nervous system.', features:['MRI & CT Scan','Epilepsy Care','Stroke Mgmt','Memory Disorders'] },
  { _id:'s3', icon:'stethoscope', title:'General Medicine',  description:'Comprehensive primary care for adults.', features:['Annual Check-ups','Chronic Disease','Vaccinations','Health Screenings'] },
  { _id:'s4', icon:'baby',        title:'Pediatrics',       description:'Specialized care from newborns to teenagers.', features:['Newborn Care','Child Vaccines','Growth Monitoring','Pediatric Surgery'] },
  { _id:'s5', icon:'bone',        title:'Orthopedics',      description:'Expert treatment for bones, joints, and muscles.', features:['Joint Replacement','Sports Medicine','Fracture Care','Spine Surgery'] },
  { _id:'s6', icon:'eye',         title:'Ophthalmology',    description:'Complete eye care from checkups to surgery.', features:['LASIK','Cataract','Glaucoma','Retinal Disorders'] },
  { _id:'s7', icon:'smile',       title:'Dermatology',      description:'Advanced skin care treatments for all conditions.', features:['Skin Cancer','Acne Treatment','Cosmetic','Eczema & Psoriasis'] },
  { _id:'s8', icon:'activity',    title:'Gynecology',       description:"Comprehensive women's health services.", features:['Prenatal Care','Gynecological Surgery','Fertility','Cancer Screening'] },
];

export default function ServicesPage() {
  const [services, setServices] = useState(defaultServices);
  useEffect(() => {
    document.title = 'Services - KrushnamCare';
    api.get('/services').then(({ data }) => { if (data.services?.length > 0) setServices(data.services); }).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      <div className="bg-gradient-to-r from-primary-600 to-cyan-500 py-16 text-center">
        <h1 className="text-4xl md:text-5xl font-display font-extrabold text-white mb-4">Our Medical Services</h1>
        <p className="text-primary-100 text-lg max-w-xl mx-auto">World-class healthcare across multiple specializations.</p>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((s, i) => {
            const Icon = iconMap[s.icon] || Heart;
            return (
              <motion.div key={s._id} initial={{ opacity:0, y:30 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ delay: i*0.08 }}
                className="card p-8 group border border-transparent hover:border-primary-200">
                <div className="w-14 h-14 rounded-2xl bg-primary-50 group-hover:bg-primary-600 flex items-center justify-center mb-5 transition-colors duration-300">
                  <Icon className="w-7 h-7 text-primary-600 group-hover:text-white transition-colors" />
                </div>
                <h3 className="text-xl font-display font-bold text-gray-800 mb-3">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed mb-5">{s.description}</p>
                <ul className="space-y-2 mb-6">
                  {(s.features || []).map(f => (
                    <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-primary-500 flex-shrink-0" />{f}
                    </li>
                  ))}
                </ul>
                <Link to="/doctors" className="inline-flex items-center gap-1.5 text-primary-600 font-semibold text-sm hover:gap-3 transition-all">
                  Book Now <ArrowRight className="w-4 h-4" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
