import { StrictMode } from 'react';
import { PaymentsPage } from './pages/PaymentsPage';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import './styles.css';
import { AuthProvider, RequireAdmin } from '@/components/Auth';
import { ToastProvider } from '@/components/Toast';
import { Layout } from '@/components/Layout';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { PlayerDetailPage, PlayersPage } from '@/pages/PlayersPage';
import { RoomsPage } from '@/pages/GamesPage';
import { AuditPage, SettingsPage } from '@/pages/ConfigPages';
import { CrashesPage } from '@/pages/CrashesPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { PremiumPage } from '@/pages/PremiumPage';
import { AdsPage, OffersPage, PlansPage } from '@/pages/MonetisePages';
import { ChallengesPage } from '@/pages/ChallengesPage';

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: (
      <RequireAdmin>
        <Layout />
      </RequireAdmin>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'players', element: <PlayersPage /> },
      { path: 'players/:id', element: <PlayerDetailPage /> },
      { path: 'rooms', element: <RoomsPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'audit', element: <AuditPage /> },
      { path: 'crashes', element: <CrashesPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'store', element: <PremiumPage /> },
      { path: 'premium', element: <Navigate to="/store" replace /> },
      { path: 'plans', element: <PlansPage /> },
      { path: 'ads', element: <AdsPage /> },
      { path: 'offers', element: <OffersPage /> },
      { path: 'challenges', element: <ChallengesPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </AuthProvider>
  </StrictMode>,
);

// A mouse wheel over a focused number box must scroll the page, not change the number.
document.addEventListener(
  'wheel',
  () => {
    const el = document.activeElement;
    if (el instanceof HTMLInputElement && el.type === 'number') el.blur();
  },
  { passive: true },
);
