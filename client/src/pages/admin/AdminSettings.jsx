import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FileText, Image, Receipt, Save, Loader2, Upload, Lock } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
// import { uploadFile, generatePath } from '../../firebase/storage';

const SETTINGS_TABS = [
  { id: 'basic',   label: 'Basic Info',     icon: FileText },
  { id: 'logo',    label: 'Logo',           icon: Image    },
  { id: 'invoice', label: 'Invoice Config', icon: Receipt  },
];

export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState('basic');
  const [settings,  setSettings]  = useState(null);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    api.get('/admin/settings').then(({ data }) => setSettings(data.settings))
      .catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2 dark:text-white">
            ⚙️ Hospital Settings
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">Manage hospital/organization information and invoice configuration</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs border border-gray-200 px-3 py-1.5 rounded-lg text-gray-500 dark:text-gray-400 dark:border-gray-700">
          <Lock className="w-3 h-3" /> ADMIN ONLY
        </span>
      </div>

      <div className="flex gap-6">
        {/* Sidebar */}
        <div className="w-48 flex-shrink-0">
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden dark:bg-gray-800 dark:border-gray-700">
            <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Settings</p>
            </div>
            <nav className="p-2 space-y-1">
              {SETTINGS_TABS.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left ${
                    activeTab === id
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}>
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {label}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1">
          {activeTab === 'basic'   && <BasicInfoTab   settings={settings} setSettings={setSettings} />}
          {activeTab === 'logo'    && <LogoTab        settings={settings} setSettings={setSettings} />}
          {activeTab === 'invoice' && <InvoiceTab     settings={settings} setSettings={setSettings} />}
        </div>
      </div>
    </div>
  );
}

// ─── Basic Info Tab ───────────────────────────────────────────────────────────
function BasicInfoTab({ settings, setSettings }) {
  const [form,   setForm]   = useState({
    hospitalName:     settings?.hospitalName     || '',
    hospitalCode:     settings?.hospitalCode     || '',
    registrationNo:   settings?.registrationNo   || '',
    hospitalType:     settings?.hospitalType     || 'Private',
    registrationType: settings?.registrationType || 'Private Limited',
    email:     settings?.email     || '',
    phone:     settings?.phone     || '',
    mobile:    settings?.mobile    || '',
    emergency: settings?.emergency || '',
    website:   settings?.website   || '',
    gstNumber: settings?.gstNumber || '',
    panNumber: settings?.panNumber || '',
    tanNumber: settings?.tanNumber || '',
    cinNumber: settings?.cinNumber || '',
    street:    settings?.street    || '',
    area:      settings?.area      || '',
    city:      settings?.city      || '',
    state:     settings?.state     || '',
    zipCode:   settings?.zipCode   || '',
    country:   settings?.country   || 'India',
  });
  const [saving, setSaving] = useState(false);
  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/admin/settings/basic', form);
      setSettings(data.settings);
      toast.success('Hospital information saved!');
    } catch { toast.error('Save failed'); }
    finally { setSaving(false); }
  };

  const Section = ({ title, children }) => (
    <div className="mb-6">
      <div className="bg-teal-600 text-white text-xs font-bold uppercase tracking-wide px-4 py-2 rounded-t-lg">
        {title}
      </div>
      <div className="border border-gray-200 border-t-0 rounded-b-lg p-4 dark:border-gray-700">
        {children}
      </div>
    </div>
  );

  const Field = ({ label, name, type='text', required, options }) => (
    <div>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 dark:text-gray-400">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {options ? (
        <select name={name} value={form[name]} onChange={handleChange}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 cursor-pointer bg-white dark:bg-gray-800 dark:border-gray-700">
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input type={type} name={name} value={form[name]} onChange={handleChange} required={required}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
      )}
    </div>
  );

  return (
    <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-xl overflow-hidden dark:bg-gray-800 dark:border-gray-700">
      <div className="p-6">
        {/* Hospital Information */}
        <Section title="Hospital Information">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Field label="Hospital Name"    name="hospitalName"     required />
            <Field label="Hospital Code (max 9)" name="hospitalCode" />
            <Field label="Registration No. * (max 8)" name="registrationNo" required />
            <Field label="Hospital Type"   name="hospitalType"    options={['Private','Government','Trust','NGO']} />
          </div>
          <div className="mt-4">
            <Field label="Registration Type" name="registrationType" options={['Private Limited','Public Limited','LLP','Partnership','Proprietorship','Trust','Society']} />
          </div>
        </Section>

        {/* Contact Details */}
        <Section title="Contact Details">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Field label="Email"        name="email"     type="email" />
            <Field label="Phone"        name="phone"     type="tel"   />
            <Field label="Mobile"       name="mobile"    type="tel"   />
            <Field label="Emergency No."name="emergency" type="tel"   />
          </div>
          <div className="mt-4">
            <Field label="Website" name="website" type="url" />
          </div>
        </Section>

        {/* Tax Details */}
        <Section title="Tax Details">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Field label="GST Number"         name="gstNumber" />
            <Field label="PAN Number"         name="panNumber" />
            <Field label="TAN Number (optional)" name="tanNumber" />
            <Field label="CIN Number (optional)" name="cinNumber" />
          </div>
        </Section>

        {/* Address */}
        <Section title="Address">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Street" name="street" />
            <Field label="Area"   name="area"   />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
            <Field label="City"     name="city"    />
            <Field label="State"    name="state"   />
            <Field label="Zip Code" name="zipCode" />
            <Field label="Country"  name="country" />
          </div>
        </Section>
      </div>

      {/* Save Button */}
      <div className="flex justify-end px-6 pb-6">
        <button type="submit" disabled={saving}
          className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors disabled:opacity-60">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : 'Save Basic Info'}
        </button>
      </div>
    </form>
  );
}

// ─── Logo Tab ─────────────────────────────────────────────────────────────────
function LogoTab({ settings, setSettings }) {
  const fileRef    = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress,  setProgress]  = useState(0);
  const [preview,   setPreview]   = useState(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('File must be under 5MB'); return; }

    // Show local preview first
    const reader = new FileReader();
    reader.onload = (r) => setPreview(r.result);
    reader.readAsDataURL(file);

    setUploading(true);
    try {
      // Try Firebase upload, fall back to base64 if not configured
      let logoUrl = '';
      try {
        const path = generatePath('hospital/logo', file.name);
        logoUrl    = await uploadFile(file, path, p => setProgress(p));
      } catch {
        // Firebase not configured - use base64 as fallback
        logoUrl = await new Promise((resolve) => {
          const r2 = new FileReader();
          r2.onload = (e) => resolve(e.target.result);
          r2.readAsDataURL(file);
        });
      }

      const { data } = await api.put('/admin/settings/logo', { logoUrl });
      setSettings(data.settings);
      toast.success('Logo updated successfully!');
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const currentLogo = settings?.logoUrl || preview;

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden dark:bg-gray-800 dark:border-gray-700">
      <div className="bg-teal-600 text-white text-xs font-bold uppercase tracking-wide px-4 py-2">
        Hospital Logo
      </div>
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Current Logo */}
          <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-4 dark:text-gray-400">Current Logo</h3>
            <div className="border border-gray-200 rounded-xl p-6 flex items-center justify-center min-h-[200px] bg-gray-50 dark:bg-gray-700/50 dark:border-gray-700">
              {currentLogo ? (
                <img src={currentLogo} alt="Hospital Logo"
                  className="max-w-full max-h-48 object-contain rounded-lg" />
              ) : (
                <div className="text-center text-gray-300">
                  <Image className="w-12 h-12 mx-auto mb-2" />
                  <p className="text-sm">No logo uploaded</p>
                </div>
              )}
            </div>
          </div>

          {/* Upload New Logo */}
          <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-4 dark:text-gray-400">Upload New Logo</h3>
            <div
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-gray-300 hover:border-teal-400 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors min-h-[200px] bg-gray-50 hover:bg-teal-50 dark:bg-gray-700/50"
            >
              <Upload className="w-10 h-10 text-gray-300 mb-3" />
              <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">Click to upload or drag and drop</p>
              <p className="text-xs text-gray-400 mt-1">PNG, JPG, GIF, WebP — max 5MB</p>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
            </div>

            {/* Upload progress */}
            {uploading && (
              <div className="mt-3">
                <div className="bg-gray-200 rounded-full h-1.5">
                  <div className="bg-teal-600 h-1.5 rounded-full transition-all" style={{ width: `${progress}%` }} />
                </div>
                <p className="text-xs text-gray-400 mt-1 text-center">{progress}% uploaded</p>
              </div>
            )}

            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="w-full mt-4 flex items-center justify-center gap-2 bg-gray-200 hover:bg-teal-100 text-gray-700 font-semibold py-2.5 rounded-xl transition-colors disabled:opacity-60 text-sm dark:text-gray-200"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {uploading ? 'Uploading...' : 'Upload Logo'}
            </button>

            <p className="text-xs text-teal-600 text-center mt-3 bg-teal-50 border border-teal-100 rounded-lg p-2">
              ℹ️ The logo will be optimized and stored securely in the cloud.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Invoice Config Tab ───────────────────────────────────────────────────────
function InvoiceTab({ settings, setSettings }) {
  const [form,   setForm]   = useState({
    invoicePrefix:  settings?.invoicePrefix  || 'INV',
    defaultTaxRate: settings?.defaultTaxRate || 18,
    paymentTerms:   settings?.paymentTerms   || 'Payment due within 30 days',
    invoiceFooter:  settings?.invoiceFooter  || '',
    bankName:       settings?.bankName       || '',
    accountName:    settings?.accountName    || '',
    accountNumber:  settings?.accountNumber  || '',
    ifscCode:       settings?.ifscCode       || '',
    branchName:     settings?.branchName     || '',
  });
  const [saving, setSaving] = useState(false);
  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/admin/settings/invoice', form);
      setSettings(data.settings);
      toast.success('Invoice configuration saved!');
    } catch { toast.error('Save failed'); }
    finally { setSaving(false); }
  };

  const Section = ({ title, children }) => (
    <div className="mb-6">
      <div className="bg-teal-600 text-white text-xs font-bold uppercase tracking-wide px-4 py-2 rounded-t-lg">{title}</div>
      <div className="border border-gray-200 border-t-0 rounded-b-lg p-4 dark:border-gray-700">{children}</div>
    </div>
  );

  return (
    <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-xl overflow-hidden dark:bg-gray-800 dark:border-gray-700">
      <div className="p-6">
        <Section title="Invoice Configuration">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 dark:text-gray-400">Invoice Prefix</label>
              <input name="invoicePrefix" value={form.invoicePrefix} onChange={handleChange}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 dark:text-gray-400">Default Tax Rate (%)</label>
              <input type="number" name="defaultTaxRate" value={form.defaultTaxRate} onChange={handleChange} min="0" max="100"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 dark:text-gray-400">Payment Terms</label>
              <input name="paymentTerms" value={form.paymentTerms} onChange={handleChange}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 dark:text-gray-400">Invoice Footer</label>
            <textarea name="invoiceFooter" value={form.invoiceFooter} onChange={handleChange} rows={3}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none dark:border-gray-700" />
          </div>
        </Section>

        <Section title="Bank Details">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 dark:text-gray-400">Bank Name</label>
              <input name="bankName" value={form.bankName} onChange={handleChange} placeholder="State Bank of India"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 dark:text-gray-400">Account Name</label>
              <input name="accountName" value={form.accountName} onChange={handleChange} placeholder="Hospital Name"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 dark:text-gray-400">Account Number</label>
              <input name="accountNumber" value={form.accountNumber} onChange={handleChange} placeholder="123456789012"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 font-mono dark:border-gray-700" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 dark:text-gray-400">IFSC Code</label>
              <input name="ifscCode" value={form.ifscCode} onChange={handleChange} placeholder="SBIN0001234"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 font-mono uppercase dark:border-gray-700" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 dark:text-gray-400">Branch Name</label>
              <input name="branchName" value={form.branchName} onChange={handleChange} placeholder="Main Branch"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 dark:border-gray-700" />
            </div>
          </div>
        </Section>
      </div>

      <div className="flex justify-end px-6 pb-6">
        <button type="submit" disabled={saving}
          className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors disabled:opacity-60">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : 'Save Invoice Config'}
        </button>
      </div>
    </form>
  );
}
