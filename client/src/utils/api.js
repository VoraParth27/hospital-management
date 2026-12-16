// client/src/utils/api.js — SHARED API WITH CROSS-MODULE HELPERS
import axios from 'axios';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: BASE_URL, timeout: 15000 });

api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('krushnam_token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('krushnam_token');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;

// ── Cross-module shared data helpers ──────────────────────────────────────────
// These ensure the same data is shown across all roles

/** Get ALL patients (accessible by admin, doctor, receptionist) */
export const getAllPatients = (page=1, limit=15, search='') =>
  api.get(`/doctors/patients?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`);

/** Get single patient with full details (EMR, appointments, invoices) */
export const getPatientDetail = (id) =>
  api.get(`/doctors/patients/${id}`);

/** Update patient (cross-module) */
export const updatePatient = (id, data) =>
  api.put(`/doctors/patients/${id}`, data);

/** Get all appointments (all roles) */
export const getAllAppointments = (params={}) =>
  api.get('/appointments', { params });

/** Update appointment status (cross-module) */
export const updateAppointmentStatus = async (id, status) => {
  const res = await api.put(`/appointments/${id}`, { status });
  return res;
};

/** Get all doctors */
export const getAllDoctors = () => api.get('/doctors');

/** Get finance overview */
export const getFinanceOverview = (from, to) =>
  api.get('/finance/overview', { params: { from, to } });

/** Get invoices for patient */
export const getPatientInvoices = (patientName) =>
  api.get(`/finance/invoices?search=${encodeURIComponent(patientName)}`);

/** Create patient (from receptionist or admin) */
export const createPatient = async (formData) => {
  // Build payload matching User model
  const payload = {
    name:     `${formData.firstName||''} ${formData.lastName||''}`.trim(),
    email:    formData.email,
    phone:    formData.phone,
    role:     'patient',
    password: formData.phone + '@Krushnam',   // default password = phone@Krushnam
    gender:   (formData.gender||'').toLowerCase(),
    bloodGroup:   formData.bloodGroup,
    dateOfBirth:  formData.dateOfBirth,
    profileImage: formData.photo || '',
    medicalNotes: formData.medicalNotes || '',
    assignedDoctor: formData.assignedDoctor || '',
    address: {
      street:  formData.streetAddress || '',
      city:    formData.city    || '',
      state:   formData.state   || '',
      country: formData.country || 'India',
      zipCode: formData.zipCode || '',
    },
    insurance: {
      policyNumber:      formData.policyNumber      || '',
      certificateNumber: formData.certificateNumber || '',
      companyTPA:        formData.companyTPA        || '',
      abhaNumber:        formData.abhaNumber        || '',
      startDate:         formData.insuranceStartDate|| null,
      sumInsured:        Number(formData.sumInsured) || 0,
    },
    medicalHistory: {
      drugAllergies:     formData.drugAllergies     || [],
      generalAllergies:  formData.generalAllergies  || [],
      currentMedication: formData.currentMedication || [],
      pastMedicalHistory:formData.pastMedicalHistory|| '',
    },
    isActive: true,
  };
  return api.post('/admin/users', payload);
};

/** Log an activity */
export const logActivity = (activity, description, resource='System', status='success') =>
  api.post('/admin/activity-logs/manual', { activity, description, resource, status }).catch(()=>{});
