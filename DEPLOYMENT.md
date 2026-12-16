# KrushnamCare — Deployment Guide

## Prerequisites
- Node.js 18+
- MongoDB Atlas account
- Firebase project
- Gmail account (for email notifications)

---

## 1. MongoDB Atlas Setup

1. Go to https://cloud.mongodb.com
2. Create a free cluster (M0)
3. Create a database user with read/write permissions
4. Whitelist IP `0.0.0.0/0` (for development) or your server IP
5. Copy the connection string to `server/.env`:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/krushnamcare
   ```

---

## 2. Firebase Project Setup

1. Go to https://console.firebase.google.com
2. Create a new project named "krushnamcare"
3. Enable the following services:

### Authentication
- Go to Authentication → Sign-in method
- Enable **Email/Password**
- Enable **Google** (add your domain to Authorized domains)

### Cloud Firestore
- Go to Firestore Database → Create database
- Start in production mode

### Firebase Storage
- Go to Storage → Get started
- Copy the `storage.rules` file content to the Rules tab

### Firebase Hosting
- Go to Hosting → Get started
- Install Firebase CLI: `npm install -g firebase-tools`
- Login: `firebase login`

4. Go to Project Settings → General → Your apps → Add web app
5. Copy the config to `client/.env`:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_FIREBASE_MEASUREMENT_ID=...
   ```

---

## 3. Gmail App Password (for email notifications)

1. Enable 2-Factor Authentication in your Gmail account
2. Go to: Google Account → Security → App passwords
3. Generate a password for "Mail" on "Other device"
4. Copy to `server/.env`:
   ```
   EMAIL_USER=your@gmail.com
   EMAIL_PASS=xxxx xxxx xxxx xxxx
   ```

---

## 4. Local Development

```bash
# Terminal 1 — Backend
cd server
npm install
# server/.env already has working local defaults (MongoDB on 127.0.0.1:27017).
# Edit it if you're using MongoDB Atlas or a different setup.
npm run seed            # Imports the real hospital data (server/seed/data/*.json)
npm run dev             # Starts on port 5000

# Terminal 2 — Frontend
cd client
npm install
npm run dev             # Starts on port 5173
```

Access the app at: http://localhost:5173

`npm run seed` wipes and reloads the 13 collections in `server/seed/data/` (users,
doctors, appointments, invoices, services, testimonials, etc.) — the real dataset,
not placeholder data. It's safe to re-run any time you want a clean slate.

### Test Login Credentials (after seeding):
| Role         | Email                     | Password    |
|--------------|---------------------------|-------------|
| Admin        | admin@krushnamcare.com         | Admin@123   |
| Doctor       | dr.johnson@krushnamcare.com    | Doctor@123  |
| Doctor       | dr.chen@krushnamcare.com       | Doctor@123  |
| Doctor       | dr.sharma@krushnamcare.com     | Doctor@123  |
| Doctor       | dr.wilson@krushnamcare.com     | Doctor@123  |
| Receptionist | reception@krushnamcare.com     | Recep@123   |
| Patient      | patient1@krushnamcare.com      | Patient@123 |
| Patient      | patient2@krushnamcare.com      | Patient@123 |
| Patient      | Register via /register    | Your choice |

(The 4 doctor accounts are reset to `Doctor@123` by the seed script — the original
export had bcrypt hashes for 3 of them with no recoverable plaintext, documented
in `server/seed/import-db.js`.)

---

## 5. Deploy Backend to Railway / Render

### Railway
```bash
# Install Railway CLI
npm install -g @railway/cli
railway login
cd server
railway init
railway up

# Set environment variables in Railway dashboard
```

### Render
1. Connect your GitHub repo
2. New Web Service → select `server` folder
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables in Render dashboard

---

## 6. Deploy Frontend to Firebase Hosting

```bash
cd client

# Build for production
npm run build

# Initialize Firebase Hosting (first time only)
firebase init hosting
# → Select your Firebase project
# → Public directory: dist
# → Single-page app: Yes
# → Overwrite index.html: No

# Deploy
firebase deploy --only hosting
```

Your app will be live at: `https://your-project.web.app`

---

## 7. Update CORS After Deployment

In `server/.env`, update:
```
CLIENT_URL=https://your-project.web.app
```

In `client/.env`, update:
```
VITE_API_URL=https://your-backend.railway.app/api
```

---

## 8. Production Checklist

- [ ] MongoDB Atlas IP whitelist updated for production server
- [ ] JWT_SECRET is a long random string (32+ chars)
- [ ] Firebase Storage rules are properly configured
- [ ] CORS origin updated to production frontend URL
- [ ] Email credentials tested
- [ ] All environment variables set in production
- [ ] Database seeded with initial admin account
- [ ] HTTPS enabled (automatic with Railway/Render/Firebase)

---

## Project Structure

```
KrushnamCare/
├── client/                    # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── appointment/    # Public booking modal
│   │   │   ├── common/         # Navbar, Footer, WhatsApp, etc.
│   │   │   └── dashboard/      # Sidebar, StatCard
│   │   ├── context/            # AuthContext, ThemeContext
│   │   ├── pages/
│   │   │   ├── auth/           # Login, Register, ForgotPassword
│   │   │   ├── admin/          # Admin dashboard pages
│   │   │   ├── doctor/         # Doctor dashboard pages
│   │   │   ├── receptionist/   # Receptionist dashboard pages
│   │   │   └── patient/        # Patient dashboard (tabs incl. review)
│   │   └── utils/               # Shared Axios API instance
│   └── firebase.json           # Only used if you wire up Firebase Hosting
└── server/                     # Node.js + Express backend
    ├── controllers/            # Auth + shared user logic
    ├── middleware/              # JWT auth middleware
    ├── models/                 # User, Doctor, Appointment (Mongoose schemas)
    ├── routes/                 # All API routes (most define their own
    │                           #   lightweight models inline — this is a
    │                           #   deliberate project pattern, not a bug)
    ├── seed/
    │   ├── data/                # The real hospital dataset (13 collections)
    │   └── import-db.js         # `npm run seed` — imports the data above
    └── index.js                 # Server entry point
```

## Notes on what this app does and doesn't use

- **Auth is JWT-only.** Despite Firebase being listed as a dependency, sign-in
  is plain email/password against MongoDB — no Firebase project is required to
  run the app. A "Continue with Google" button exists on the login screen but
  is intentionally disabled with a clear message, since no Firebase client SDK
  is wired up in this build.
- **Image uploads use base64, not cloud storage.** Where the UI lets you
  upload a logo or profile photo, the file is read directly as base64 and
  stored as a data URL — no Firebase Storage, no S3, nothing external
  required. This works out of the box but isn't ideal for very large images
  or a real production deployment; swapping in real object storage later is
  a contained change (one function per upload spot).

