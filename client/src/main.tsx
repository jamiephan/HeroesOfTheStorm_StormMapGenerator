import React from 'react';
import { createRoot } from 'react-dom/client';
import { i18nReady } from './i18n';
import App from './App';

import 'bootswatch/dist/vapor/bootstrap.min.css';
import './style.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  void i18nReady.finally(() => {
    createRoot(rootEl).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    );
  });
}
