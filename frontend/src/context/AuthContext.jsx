import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [university, setUniversity] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) fetchMe();
    else setLoading(false);
  }, []);

  const fetchMe = async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setUniversity(data.university);
    } catch {
      localStorage.removeItem('token');
    } finally { setLoading(false); }
  };

  const login = async ({ email, universityCode, otp, isSuperAdmin }) => {
    const { data } = await api.post('/auth/verify-login-otp', { email, universityCode, otp, isSuperAdmin });
    localStorage.setItem('token', data.token);
    setUser(data.user);
    setUniversity(data.university);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setUniversity(null);
  };

  return (
    <AuthContext.Provider value={{ user, university, loading, login, logout, fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);