import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/global.css';
import { Toaster } from 'react-hot-toast';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: '#1a1a3e',
          color: '#f8fafc',
          border: '1px solid rgba(124,58,237,0.3)',
          borderRadius: '12px',
        },
      }}
    />
  </React.StrictMode>
);