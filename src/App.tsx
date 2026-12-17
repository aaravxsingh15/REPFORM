import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router';
import { Nav } from './components/Nav';
import { useSettings } from './hooks';
import { popBackHandler } from './hooks';
import { isNative } from './platform/native';
import { UpdatePrompt } from './components/UpdatePrompt';
import Home from './pages/Home';
import Start from './pages/Start';
import WorkoutPage from './pages/Workout';

const Routines = lazy(() => import('./pages/Routines'));
const RoutineEditor = lazy(() => import('./pages/RoutineEditor'));
const Summary = lazy(() => import('./pages/Summary'));
const History = lazy(() => import('./pages/History'));
const Progress = lazy(() => import('./pages/Progress'));
const Profile = lazy(() => import('./pages/Profile'));
const Exercises = lazy(() => import('./pages/Exercises'));
const ExerciseDetail = lazy(() => import('./pages/ExerciseDetail'));
const Programs = lazy(() => import('./pages/Programs'));
const ProgramDetail = lazy(() => import('./pages/ProgramDetail'));
const Builder = lazy(() => import('./pages/Builder'));
const Tools = lazy(() => import('./pages/Tools'));
const Challenge = lazy(() => import('./pages/Challenge'));
const Measurements = lazy(() => import('./pages/Measurements'));
const Onboarding = lazy(() => import('./pages/Onboarding'));
const Legal = lazy(() => import('./pages/Legal'));
const Download = lazy(() => import('./pages/Download'));
const Account = lazy(() => import('./pages/Account'));

export default function App() {
  const s = useSettings();
  const loc = useLocation();
  const nav = useNavigate();

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const light = s.theme === 'light' || (s.theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('light', light);
      document.documentElement.classList.toggle('dark', !light);
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', light ? '#F4F5F4' : '#080909');
    };
    apply(); mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [s.theme]);

  // Android hardware back button: close the top sheet, else go back, else exit.
  useEffect(() => {
    if (!isNative()) return;
    let remove: (() => void) | undefined;
    void import('@capacitor/app').then(({ App: CapApp }) => {
      const h = CapApp.addListener('backButton', () => {
        if (popBackHandler()) return;
        if (window.location.pathname !== '/') nav(-1);
        else void CapApp.minimizeApp();
      });
      remove = () => void h.then((x) => x.remove());
    });
    return () => remove?.();
  }, [nav]);

  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  const hideNav = loc.pathname.startsWith('/onboarding') || loc.pathname.startsWith('/download');
  return (
    <div className="min-h-full">
      <Suspense fallback={<div className="p-8 text-center text-muted">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/start" element={<Start />} />
          <Route path="/workout" element={<WorkoutPage />} />
          <Route path="/workout/:id" element={<Summary />} />
          <Route path="/routines" element={<Routines />} />
          <Route path="/routines/:id" element={<RoutineEditor />} />
          <Route path="/history" element={<History />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/account" element={<Account />} />
          <Route path="/exercises" element={<Exercises />} />
          <Route path="/exercises/:id" element={<ExerciseDetail />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/programs/:id" element={<ProgramDetail />} />
          <Route path="/builder" element={<Builder />} />
          <Route path="/tools" element={<Tools />} />
          <Route path="/tools/:tool" element={<Tools />} />
          <Route path="/challenge" element={<Challenge />} />
          <Route path="/measurements" element={<Measurements />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/legal/:doc" element={<Legal />} />
          <Route path="/download" element={<Download />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Suspense>
      {!hideNav && <Nav />}
      <UpdatePrompt />
    </div>
  );
}
