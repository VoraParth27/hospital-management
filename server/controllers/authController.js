const User      = require('../models/User');
const jwt       = require('jsonwebtoken');
const nodemailer= require('nodemailer');

// Generate JWT token
const generateToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

// Password-reset tokens are NOT login tokens: short-lived and tagged so the
// auth middleware rejects them as API credentials.
const generateResetToken = (user) =>
  jwt.sign({ id: user._id, purpose: 'password-reset' }, process.env.JWT_SECRET, { expiresIn: '30m' });

// ─── REGISTER ─────────────────────────────────────────────────────────────────
exports.register = async (req, res) => {
  try {
    console.log('📥 Register request:', (req.body && req.body.email) || '(no email)');

    const { name, email, password, phone } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password are required',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    // Check if email already exists
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered. Please login instead.',
      });
    }

    // Create user in MongoDB
    const user = await User.create({
      name:     name.trim(),
      email:    email.toLowerCase().trim(),
      password: password,
      phone:    phone || '',
      role:     'patient',
      isActive: true,
    });

    console.log('✅ User created:', user._id, user.email);

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      token,
      user: {
        _id:          user._id,
        name:         user.name,
        email:        user.email,
        role:         user.role,
        phone:        user.phone,
        profileImage: user.profileImage,
      },
    });

  } catch (err) {
    console.error('❌ Register error:', err.message);

    // Handle duplicate key error from MongoDB
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered. Please login instead.',
      });
    }

    res.status(500).json({
      success: false,
      message: err.message || 'Registration failed',
    });
  }
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    console.log('📥 Login request:', req.body.email);

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    // Find user and include password
    const user = await User.findOne({
      email: email.toLowerCase().trim()
    }).select('+password');

    console.log('👤 User found:', user ? user.email : 'NOT FOUND');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'No account found with this email',
      });
    }

    if (!user.password) {
      return res.status(401).json({
        success: false,
        message: 'Please use Google login for this account',
      });
    }

    const isMatch = await user.comparePassword(password);
    console.log('🔑 Password match:', isMatch);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account has been deactivated',
      });
    }

    const token = generateToken(user);

    res.json({
      success: true,
      token,
      user: {
        _id:          user._id,
        name:         user.name,
        email:        user.email,
        role:         user.role,
        phone:        user.phone,
        profileImage: user.profileImage,
      },
    });

  } catch (err) {
    console.error('❌ Login error:', err.message);
    res.status(500).json({
      success: false,
      message: err.message || 'Login failed',
    });
  }
};

// ─── MOBILE OTP LOGIN ─────────────────────────────────────────────────────────
// No real SMS gateway is configured for this project, so the OTP is a fixed
// demo code (default "1234", overridable via DEFAULT_OTP in .env) rather than
// a randomly generated one. Swapping in a real provider (Twilio, MSG91, etc.)
// later only means: generate+store a random code in sendOtp, send it via the
// provider's API instead of skipping straight to a fixed value, and check the
// stored code in verifyOtp instead of comparing against DEFAULT_OTP.
const DEMO_OTP = process.env.DEFAULT_OTP || '1234';

// Normalizes a phone number down to its last 10 digits so "+91 999 888 7777",
// "9998887777", and "919998887777" all match the same stored number
// regardless of formatting or country-code prefix.
function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.slice(-10);
}

// Escapes regex metacharacters in each digit (not strictly needed for pure
// digits, but keeps this safe if normalizePhone's input assumptions ever
// change) and builds a pattern that matches the digits in order with any
// number of non-digit characters (spaces, dashes, +91, etc.) allowed
// between them. A plain `${last10}$` regex — the first version of this —
// only matches when the stored value has zero formatting, so it silently
// never matched real data like "+91 999 888 7777" and OTP login could
// never find any account at all.
function phoneMatchPattern(last10) {
  return last10.split('').join('\\D*') + '\\D*$';
}

async function findUserByPhone(rawPhone) {
  const last10 = normalizePhone(rawPhone);
  if (last10.length !== 10) return null;
  return User.findOne({ phone: { $regex: phoneMatchPattern(last10) } });
}

exports.sendOtp = async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone || normalizePhone(phone).length !== 10) {
      return res.status(400).json({ success:false, message:'Enter a valid 10-digit mobile number' });
    }
    const user = await findUserByPhone(phone);
    if (!user) {
      return res.status(404).json({ success:false, message:'No account found with this mobile number' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success:false, message:'Account has been deactivated' });
    }
    if (user.role !== 'patient') {
      return res.status(403).json({ success:false, message:'Staff accounts must sign in with email and password' });
    }
    // In a real deployment this is where the OTP would be generated and
    // sent via SMS. Here it's always the fixed demo code.
    console.log(`📱 OTP for ${phone}: ${DEMO_OTP} (demo mode — no SMS sent)`);
    res.json({ success:true, message:'OTP sent to your mobile number' });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message || 'Could not send OTP' });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      return res.status(400).json({ success:false, message:'Phone number and OTP are required' });
    }
    if (String(otp).trim() !== String(DEMO_OTP)) {
      return res.status(401).json({ success:false, message:'Invalid OTP' });
    }
    const user = await findUserByPhone(phone);
    if (!user) {
      return res.status(404).json({ success:false, message:'No account found with this mobile number' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success:false, message:'Account has been deactivated' });
    }
    if (user.role !== 'patient') {
      return res.status(403).json({ success:false, message:'Staff accounts must sign in with email and password' });
    }

    const token = generateToken(user);
    res.json({
      success: true,
      token,
      user: {
        _id:          user._id,
        name:         user.name,
        email:        user.email,
        role:         user.role,
        phone:        user.phone,
        profileImage: user.profileImage,
      },
    });
  } catch (err) {
    res.status(500).json({ success:false, message: err.message || 'OTP verification failed' });
  }
};

// ─── FIREBASE / GOOGLE AUTH ───────────────────────────────────────────────────
exports.firebaseAuth = async (req, res) => {
  // Disabled on purpose: the old version trusted the e-mail sent by the browser
  // without verifying a Firebase ID token, so anybody could sign in as any
  // account (including admin) by POSTing that e-mail. Re-enable only together
  // with firebase-admin `verifyIdToken` verification.
  return res.status(501).json({ success:false, message:'Google sign-in is not enabled. Please sign in with email and password.' });
};

// ─── GET CURRENT USER ─────────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── FORGOT PASSWORD ──────────────────────────────────────────────────────────
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: String(email || '').toLowerCase().trim() });
    if (!user) {
      return res.json({
        success: true,
        message: 'If that email exists, a reset link has been sent.',
      });
    }

    const resetToken = generateResetToken(user);
    const resetUrl   = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;

    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      });
      await transporter.sendMail({
        from:    `"KrushnamCare" <${process.env.EMAIL_USER}>`,
        to:      user.email,
        subject: 'Password Reset - KrushnamCare',
        html:    `<p>Click <a href="${resetUrl}">here</a> to reset your password.</p>`,
      });
    } catch (emailErr) {
      console.warn('Email send failed:', emailErr.message);
    }

    res.json({ success: true, message: 'Password reset email sent.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── CHANGE PASSWORD (logged-in user) ─────────────────────────────────────────
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Current password is incorrect' });

    user.password = newPassword; // pre-save hook hashes it
    await user.save();

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── RESET PASSWORD ───────────────────────────────────────────────────────────
exports.resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ success:false, message:'Token and new password are required' });
    if (String(password).length < 6) return res.status(400).json({ success:false, message:'Password must be at least 6 characters' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.purpose !== 'password-reset') throw new Error('wrong token type');
    const user    = await User.findById(decoded.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    user.password = password;
    await user.save();
    res.json({ success: true, message: 'Password reset successfully.' });
  } catch (err) {
    res.status(400).json({ success: false, message: 'Invalid or expired token' });
  }
};
