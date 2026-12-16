// client/src/components/common/Footer.jsx
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gray-900 dark:bg-gray-950 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">

          {/* Brand */}
          <div className="lg:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <img src="/logo.jpeg" alt="KrushnamCare logo" className="w-9 h-9 rounded-full object-cover" />
              <span className="text-lg font-bold text-white">KrushnamCare</span>
            </Link>
            <p className="text-sm text-gray-400 leading-relaxed mb-5 max-w-xs">
              Providing quality healthcare with compassionate, patient-first care since 2020.
            </p>
            <div className="space-y-2.5">
              {[
                { Icon:Phone, text:'+91 022-40709812' },
                { Icon:Mail,  text:'contact@krushnamcare.com' },
                { Icon:MapPin,text:'Mumbai, Maharashtra' },
              ].map(({ Icon, text }) => (
                <div key={text} className="flex items-center gap-2.5 text-sm text-gray-400">
                  <Icon className="w-3.5 h-3.5 text-teal-500 flex-shrink-0" />
                  {text}
                </div>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          {[
            { title:'Company',  links:[{l:'About Us',p:'/'},{l:'Services',p:'/services'},{l:'Doctors',p:'/doctors'},{l:'Contact',p:'/contact'}] },
            { title:'Patients', links:[{l:'Book Appointment',p:'/'},{l:'Patient Portal',p:'/login'},{l:'Medical Records',p:'/login'},{l:'Insurance',p:'/'}] },
            { title:'Support',  links:[{l:'FAQ',p:'/'},{l:'Privacy Policy',p:'/'},{l:'Terms',p:'/'},{l:'Help Center',p:'/'}] },
          ].map(({ title, links }) => (
            <div key={title}>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">{title}</h4>
              <ul className="space-y-2.5">
                {links.map(({ l, p }) => (
                  <li key={l}>
                    <Link to={p} className="text-sm text-gray-400 hover:text-teal-400 transition-colors">{l}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-gray-500">© {new Date().getFullYear()} KrushnamCare. All rights reserved.</p>
          <p className="text-xs text-gray-600">Made with ❤️ for better healthcare</p>
        </div>
      </div>
    </footer>
  );
}
