// ===== APP ENTRY POINT =====
// This file bootstraps the React application.
// It renders the App component inside the root DOM element.

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
