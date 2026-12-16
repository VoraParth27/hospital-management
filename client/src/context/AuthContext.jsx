// client/src/context/AuthContext.jsx — JWT ONLY, no Firebase
import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  // axios rejects on any non-2xx response before a `const { data } = await
  // api.post(...)` line ever runs — so a plain try-less call never reaches
  // the backend's actual error message; every caller was instead getting
  // axios's generic "Request failed with status code 401" text. This
  // normalizes any API error down to a clean Error carrying the real
  // backend message, so every auth action below (and anything that calls
  // them) shows the person what actually went wrong.
  const callApi = async (method, url, body) => {
    try {
      const { data } = await api[method](url, body);
      if (!data.success) throw new Error(data.message || 'Request failed');
      return data;
    } catch (err) {
      throw new Error(err.response?.data?.message || err.message || 'Request failed');
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('krushnam_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me').then(({ data }) => {
      if (data.success) setUser(data.user);
      else localStorage.removeItem('krushnam_token');
    }).catch(() => localStorage.removeItem('krushnam_token'))
    .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const data = await callApi('post', '/auth/login', { email, password });
    localStorage.setItem('krushnam_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (name, email, password, role = 'patient', phone = '') => {
    const data = await callApi('post', '/auth/register', { name, email, password, role, phone });
    localStorage.setItem('krushnam_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const forgotPassword = async (email) => callApi('post', '/auth/forgot-password', { email });

  const resetPassword = async (token, password) => callApi('post', '/auth/reset-password', { token, password });

  const sendOtp = async (phone) => callApi('post', '/auth/send-otp', { phone });

  const verifyOtp = async (phone, otp) => {
    const data = await callApi('post', '/auth/verify-otp', { phone, otp });
    localStorage.setItem('krushnam_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('krushnam_token');
    setUser(null);
  };

  // Firebase/Google sign-in isn't wired up on the client in this build (no
  // Firebase SDK is initialized). Rather than silently pretending it works,
  // this gives the login screen a clear, honest error instead of a raw
  // "is not a function" crash when someone taps "Continue with Google".
  const loginWithGoogle = async () => {
    throw new Error('Google sign-in is not configured for this deployment. Please sign in with email and password.');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, forgotPassword, resetPassword, loginWithGoogle, sendOtp, verifyOtp }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};
