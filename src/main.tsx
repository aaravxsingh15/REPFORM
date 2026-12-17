import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './styles.css';
import App from './App';
import { checkTimerAlarm, useWorkout } from './store/workout';
import { startAutoSync } from './lib/sync';

void useWorkout.getState().init();
// Timer alarm is derived from the persisted deadline, so it is correct after backgrounding/restore.
setInterval(checkTimerAlarm, 500);
document.addEventListener('visibilitychange', checkTimerAlarm);
startAutoSync();
// Ask the browser to keep IndexedDB data from being evicted under storage pressure.
void navigator.storage?.persist?.().catch(() => undefined);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
