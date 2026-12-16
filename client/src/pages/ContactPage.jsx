// client/src/pages/ContactPage.jsx — FIXED send message
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Phone, Mail, MapPin, Send, Loader2, CheckCircle } from 'lucide-react';
import api   from '../utils/api';
import toast from 'react-hot-toast';

export default function ContactPage() {
  const [form, setForm] = useState({ name:'', email:'', phone:'', subject:'', message:'' });
  const [loading,  setLoading]  = useState(false);
  const [sent,     setSent]     = useState(false);

  const update = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error('Name, email and message are required');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/contact', form);
      if (data.success) {
        setSent(true);
        setForm({ name:'', email:'', phone:'', subject:'', message:'' });
        toast.success('Message sent successfully! We will get back to you soon.');
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message. Please try again.');
    }
    setLoading(false);
  };

  const CONTACT_INFO = [
    { icon: Phone, label:'Call Us',      value:'+91 022-40709812',        color:'text-teal-600'  },
    { icon: Mail,  label:'Email Us',     value:'contact@krushnamcare.com',     color:'text-blue-600'  },
    { icon: MapPin,label:'Visit Us',     value:'Mumbai, Maharashtra, India', color:'text-purple-600'},
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pt-20">
      {/* Header — matches Services / Doctors */}
      <div className="bg-gradient-to-r from-primary-600 to-cyan-500 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-display font-extrabold text-white mb-4">
            Contact Us
          </h1>
          <p className="text-primary-100 text-lg max-w-xl mx-auto">
            Have questions? We'd love to hear from you. Send us a message and we'll respond as soon as possible.
          </p>
        </div>
      </div>

      <div className="pb-16 px-4">
        <div className="max-w-6xl mx-auto pt-10">

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Contact Info Cards */}
            <div className="space-y-4">
              {CONTACT_INFO.map(({ icon: Icon, label, value, color }, i) => (
                <motion.div key={label} initial={{opacity:0,x:-20}} animate={{opacity:1,x:0}} transition={{delay:i*0.1}}
                  className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-5 h-5 ${color}`} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-0.5">{label}</p>
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">{value}</p>
                  </div>
                </motion.div>
              ))}

              {/* Map placeholder */}
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden h-44 relative">
                <div className="absolute inset-0 bg-gradient-to-br from-teal-100 to-blue-100 dark:from-teal-900/30 dark:to-blue-900/30 flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="w-8 h-8 text-teal-500 mx-auto mb-2" />
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">Mumbai, Maharashtra</p>
                    <p className="text-xs text-gray-400">India</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}}
              className="lg:col-span-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 md:p-8">

              {sent ? (
                <div className="flex flex-col items-center justify-center h-full py-16 text-center">
                  <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
                    <CheckCircle className="w-8 h-8 text-green-500" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">Message Sent!</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    Thank you for contacting us. We'll get back to you within 24 hours.
                  </p>
                  <button onClick={() => setSent(false)}
                    className="text-sm text-teal-600 font-semibold hover:underline">
                    Send another message
                  </button>
                </div>
              ) : (
                <>
                  <div className="mb-6">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-1">Send us a Message</h2>
                    <p className="text-sm text-gray-400 dark:text-gray-500">We'll respond within 24 hours</p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                          Your Name <span className="text-red-500">*</span>
                        </label>
                        <input type="text" value={form.name} onChange={update('name')}
                          placeholder="Full name"
                          className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50 dark:bg-gray-700 dark:text-white" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                          Email Address <span className="text-red-500">*</span>
                        </label>
                        <input type="email" value={form.email} onChange={update('email')}
                          placeholder="your@email.com"
                          className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50 dark:bg-gray-700 dark:text-white" />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Phone Number</label>
                        <input type="tel" value={form.phone} onChange={update('phone')}
                          placeholder="+91 xxxxx xxxxx"
                          className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50 dark:bg-gray-700 dark:text-white" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Subject</label>
                        <select value={form.subject} onChange={update('subject')}
                          className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50 dark:bg-gray-700 dark:text-white cursor-pointer">
                          <option value="">Select subject</option>
                          {['Appointment Query','Medical Records','Billing & Insurance','General Inquiry','Feedback','Emergency'].map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                        Message <span className="text-red-500">*</span>
                      </label>
                      <textarea rows={5} value={form.message} onChange={update('message')}
                        placeholder="Describe your query in detail..."
                        className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none bg-gray-50 dark:bg-gray-700 dark:text-white" />
                    </div>

                    <button type="submit" disabled={loading}
                      className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60 text-sm">
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      {loading ? 'Sending...' : 'Send Message'}
                    </button>
                  </form>
                </>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
