import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import { browser } from 'wxt/browser';
import { STORAGE_KEYS } from '@/src/lib/storage';
import '@/src/theme/tokens.css';
import './style.css';

document.documentElement.dataset.theme = 'dark';
void browser.storage.local.get(STORAGE_KEYS.theme).then((result) => {
  const theme = result[STORAGE_KEYS.theme];
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme;
  }
});

// Initial focus belongs to this mount only. Subscribing to the preference
// here would steal focus in existing tabs when Settings changes elsewhere.
export function mountDashboard({ initialFocus }: { initialFocus: 'address-bar' | 'search' }) {
  const root = document.getElementById('root');
  if (!root) throw new Error('Missing OpenDial dashboard root');
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <App focusSearch={initialFocus === 'search'} />
    </React.StrictMode>,
  );
}
