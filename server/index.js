// server/index.js — FINAL COMPLETE (all 11 routes)
const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const dotenv   = require('dotenv');
const path     = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();

// ── CORS ──────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:5173','http://localhost:3000','http://127.0.0.1:5173'],
  credentials: true,
  methods: ['GET','POST','PUT','DELETE','PATCH','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));
app.use(express.json({ limit:'50mb' }));
app.use(express.urlencoded({ extended:true, limit:'50mb' }));

// ── Root — fixes "Route not found: /" ─────────────────────────────────────────
app.get('/', (_req, res) => {
  res.json({ success:true, message:'KrushnamCare API running ✅', health:'/api/health' });
});

// ── ALL ROUTES ─────────────────────────────────────────────────────────────────
app.use('/api/auth',         require('./routes/auth'));
app.use('/api/users',        require('./routes/users'));
app.use('/api/doctors',      require('./routes/doctors'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/services',     require('./routes/services'));
app.use('/api/testimonials', require('./routes/testimonials'));
app.use('/api/contact',      require('./routes/contact'));
app.use('/api/upload',       require('./routes/upload'));
app.use('/api/admin',        require('./routes/admin'));
app.use('/api/finance',      require('./routes/finance'));
app.use('/api/claim-forms',  require('./routes/claimForms'));

// ── Health check ───────────────────────────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  const counts = {};
  const dbOk   = mongoose.connection.readyState === 1;
  if (dbOk) {
    try {
      const checks = [
        ['User','users'], ['Appointment','appointments'], ['Invoice','invoices'],
        ['EMR','emrs'], ['Prescription','prescriptions'], ['Medicine','medicines'],
        ['Service','services'], ['Testimonial','testimonials'], ['ActivityLog','activitylogs'],
        ['ClaimForm','claimforms'],
      ];
      for (const [model, key] of checks) {
        if (mongoose.models[model]) {
          counts[key] = await mongoose.models[model].countDocuments();
        }
      }
      if (mongoose.models.User) {
        counts.patients      = await mongoose.models.User.countDocuments({ role:'patient' });
        counts.doctors       = await mongoose.models.User.countDocuments({ role:'doctor'  });
        counts.receptionists = await mongoose.models.User.countDocuments({ role:'receptionist' });
      }
    } catch {}
  }
  res.json({
    success:  true,
    status:   'OK',
    database: dbOk ? 'Connected ✅' : 'Disconnected ❌',
    counts,
    routes: [
      '/api/auth','/api/users','/api/doctors','/api/appointments',
      '/api/services','/api/testimonials','/api/contact','/api/upload',
      '/api/admin','/api/finance','/api/claim-forms',
    ],
    time: new Date().toISOString(),
  });
});

// ── 404 for /api/* ─────────────────────────────────────────────────────────────
app.use('/api/*', (req, res) => {
  res.status(404).json({ success:false, message:`Not found: ${req.method} ${req.path}` });
});

// ── Global error handler ───────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('❌ Error:', err.message);
  res.status(err.statusCode || 500).json({ success:false, message:err.message || 'Server error' });
});

// ── Start ──────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const URI  = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/krushnamcare';

mongoose.connect(URI)
  .then(() => {
    console.log('✅ MongoDB connected:', URI.split('/').pop());
    app.listen(PORT, () => {
      console.log(`🚀 Server:  http://localhost:${PORT}`);
      console.log(`🏥 Health:  http://localhost:${PORT}/api/health`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB failed:', err.message);
    console.error('   Run:  net start MongoDB');
    process.exit(1);
  });
