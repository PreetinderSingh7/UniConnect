import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// ⚠️ CHANGE THIS to your computer's local IP when testing on phone
// Find it by running: ipconfig (Windows) or ifconfig (Mac/Linux)
// Example: 'http://192.168.1.5:5000/api'
// For emulator use: 'http://10.0.2.2:5000/api'
export const BASE_URL = 'http://10.11.191.14:5000/api';

// export const BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync('uniconnect_token');
      if (token) config.headers.Authorization = `Bearer ${token}`;
    } catch (e) {}
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 globally
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync('uniconnect_token');
    }
    return Promise.reject(error);
  }
);

export default api;