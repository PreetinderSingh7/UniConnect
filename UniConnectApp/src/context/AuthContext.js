import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import api from '../config/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [university, setUniversity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const storedToken = await SecureStore.getItemAsync('uniconnect_token');
      if (storedToken) {
        setToken(storedToken);
        await fetchMe();
      }
    } catch (e) {
      console.log('Auth load error:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMe = async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setUniversity(res.data.university);
      return res.data.user;
    } catch (e) {
      await SecureStore.deleteItemAsync('uniconnect_token');
      setUser(null);
      setUniversity(null);
      return null;
    }
  };

  const login = async (tokenValue, userData) => {
    await SecureStore.setItemAsync('uniconnect_token', tokenValue);
    setToken(tokenValue);
    setUser(userData);
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync('uniconnect_token');
    setToken(null);
    setUser(null);
    setUniversity(null);
  };

  return (
    <AuthContext.Provider value={{ user, university, loading, token, login, logout, fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);