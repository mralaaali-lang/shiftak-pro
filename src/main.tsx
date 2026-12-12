import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import * as Sentry from '@sentry/react';
import { checkConfig } from './lib/config-check';
import { migrations } from './lib/migrations.registry';
import { runMigrations } from './lib/migrations';
import App from './App';
import './index.css';

checkConfig();
runMigrations(migrations).catch(console.warn);

const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN || '';

if (SENTRY_DSN) {
  if (SENTRY_DSN.includes('examplePublicKey') && import.meta.env.PROD) {
    console.warn('[Sentry] Using sandbox DSN in production! Set VITE_SENTRY_DSN to a real DSN in .env');
  }
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: import.meta.env.MODE || 'production',
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 0.2,
    beforeSend(event) {
      if (event.exception?.values?.[0]?.type === 'ChunkLoadError') {
        return null;
      }
      return event;
    },
  });
}

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
