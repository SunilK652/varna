import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ShopProvider } from './cart.jsx';
import { AuthProvider } from './auth.jsx';
import './styles.css';
createRoot(document.getElementById('root')).render(<BrowserRouter><AuthProvider><ShopProvider><App /></ShopProvider></AuthProvider></BrowserRouter>);

if ('serviceWorker' in navigator && import.meta.env.PROD) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
