import React from 'react';
import { createRoot } from 'react-dom/client';
import './i18n';
import App from './App';

import './style.css';
import 'bootswatch/dist/vapor/bootstrap.min.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
