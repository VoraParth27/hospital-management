# 🏥 Hospital Management System

A modern, full-stack Hospital Management System built using the **MERN Stack and Firebase**. AvdCare is designed to simplify hospital operations by providing dedicated dashboards for administrators, doctors, receptionists, and patients.

The platform helps manage appointments, patient records, doctor schedules, authentication, notifications, and hospital operations through a centralized system.

## ✨ Key Features

### 🔐 Authentication & Security
- Firebase Authentication.
- Email and Password Login.
- Google Authentication.
- JWT-based API authentication.
- Role-based access control.
- Protected dashboards and routes.

### 👨‍💼 Admin Dashboard
- Complete hospital management.
- Manage doctors and staff.
- Manage patients and receptionists.
- Monitor appointments and schedules.
- Centralized system administration.
- Dashboard statistics and activity monitoring.

### 👨‍⚕️ Doctor Dashboard
- Doctor profile management.
- View upcoming appointments.
- Manage appointment schedules.
- Access patient information.
- Manage appointment status.

### 🏥 Receptionist Dashboard
- Register and manage patients.
- Book patient appointments.
- Manage appointment records.
- View doctor availability.
- Handle patient booking operations.

### 🧑‍🤝‍🧑 Patient Dashboard
- Patient registration and login.
- View available doctors.
- Book appointments online.
- View appointment history.
- Track appointment status.
- Manage personal information.

### 🔔 Notifications & Communication
- Firebase Cloud Messaging (FCM).
- Real-time push notifications.
- Email notifications.
- WhatsApp contact integration.

### 📁 Cloud Storage
- Firebase Storage integration.
- Secure file and document storage.
- Cloud-based media management.

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- Framer Motion

### Backend
- Node.js
- Express.js
- REST API

### Database
- MongoDB Atlas
- Mongoose

### Authentication
- Firebase Authentication
- JSON Web Token (JWT)

### Cloud Services
- Firebase Storage
- Firebase Cloud Messaging
- Firebase Hosting

## 📂 Project Structure

```text
AvdCare/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── assets/
│   │   ├── services/
│   │   ├── context/
│   │   └── App.jsx
│   ├── .env
│   └── package.json
│
├── server/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── config/
│   ├── utils/
│   ├── .env
│   └── package.json
│
├── README.md
└── .gitignore
```

*Note: This is an illustrative project structure. Actual folders may vary.*

## 🚀 Quick Start – Installation Guide

Follow these steps to run AvdCare on your local machine.

### Prerequisites

Install the following software:

- Node.js (LTS version)
- npm
- Git
- MongoDB Atlas account
- Firebase account
- VS Code (recommended)

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Navigate to the project directory:

```bash
cd AvdCare
```

### 2. Install Server Dependencies

```bash
cd server
npm install
```

### 3. Install Client Dependencies

Open another terminal or navigate back to the root directory:

```bash
cd client
npm install
```

## ⚙️ Environment Variables

Create two separate `.env` files to configure the application.

### 1. Server Configuration

Create `server/.env`:

```env
MONGODB_URI=your_mongodb_atlas_connection_string

JWT_SECRET=your_super_secret_jwt_key

EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_email_app_password

PORT=5000

CLIENT_URL=http://localhost:5173
```

### 2. Client Configuration

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api

VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=G-xxxxxxxxxx

VITE_WHATSAPP_NUMBER=+91XXXXXXXXXX
```

**Important:** Replace all placeholder values with your actual credentials. Never upload `.env` files or private credentials to GitHub.

## 🗄️ MongoDB Atlas Setup

1. Visit https://www.mongodb.com/atlas.
2. Create a MongoDB Atlas account.
3. Create a new database cluster.
4. Create a database user.
5. Configure network access.
6. Copy your MongoDB connection string.
7. Add it to `server/.env` as `MONGODB_URI`.

## 🔥 Firebase Setup

1. Visit https://console.firebase.google.com/.
2. Create a new Firebase project.
3. Enable Email/Password authentication.
4. Enable Google authentication.
5. Configure Cloud Firestore if required by the application.
6. Enable Firebase Storage.
7. Configure Firebase Cloud Messaging.
8. Enable Firebase Hosting if deploying the frontend.
9. Copy Firebase configuration values into `client/.env`.

## ▶️ Run the Application

Start the backend and frontend in separate terminals.

### Terminal 1 – Backend Server

```bash
cd server
npm run dev
```

Backend API:

http://localhost:5000

### Terminal 2 – Frontend Application

```bash
cd client
npm run dev
```

Frontend Application:

http://localhost:5173

## 👥 User Roles & Permissions

| User Role | Main Responsibilities |
|---|---|
| Admin | Complete hospital management |
| Doctor | Appointments and schedules |
| Receptionist | Patient registration and booking |
| Patient | Appointment booking and tracking |

Each role has a dedicated dashboard with role-specific functionality.

## 🔔 Notification System

AvdCare integrates Firebase Cloud Messaging to support push notifications and keep users informed about important appointment updates.

## 📱 Responsive Design

The application is designed to provide a consistent user experience across:

- Desktop computers
- Laptops
- Tablets
- Mobile devices

## 🔒 Security Considerations

- Store sensitive credentials in environment variables.
- Protect backend routes using authentication middleware.
- Implement role-based authorization.
- Validate and sanitize user input.
- Restrict database access.
- Configure Firebase security rules.
- Use HTTPS in production.
- Never expose private keys or database passwords.

## 🚀 Deployment

Recommended deployment platforms:

| Component | Hosting Platform |
|---|---|
| Frontend | Firebase Hosting / Vercel |
| Backend | Render / Railway / VPS |
| Database | MongoDB Atlas |
| Authentication | Firebase Authentication |
| File Storage | Firebase Storage |

Configure production environment variables and update API URLs before deployment.

## 👨‍💻 Developer

**Parth Vora**

Master's Student in Information Technology

**Technical Interests:**
- Full-Stack Web Development
- MERN Stack
- Python & Django
- Artificial Intelligence
- Machine Learning

## ⭐ Support

If you find this project useful, consider giving it a ⭐ on GitHub.

---

**AvdCare – Smarter Hospital Management, Better Healthcare Experiences. ❤️**
