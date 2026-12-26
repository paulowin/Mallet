import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { AuthProvider, useAuth } from './hooks/AuthProvider';
import { ComingSoon } from './pages/ComingSoon';
import { Home } from './pages/Home';
import { Loans } from './pages/Loans';
import { Login } from './pages/Login';
import { More } from './pages/More';
import { RecurringPage } from './pages/RecurringPage';
import { Transactions } from './pages/Transactions';

function Gate() {
  const auth = useAuth();
  if (auth.status === 'loading') {
    return <div className="flex min-h-dvh items-center justify-center text-muted">Chargement…</div>;
  }
  if (auth.status === 'signedOut') return <Login error={auth.error} />;

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Home />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="prets" element={<Loans />} />
        <Route path="objectifs" element={<ComingSoon title="Objectifs" step="Objectifs" />} />
        <Route path="plus" element={<More />} />
        <Route path="plus/depenses-fixes" element={<RecurringPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Gate />
      </BrowserRouter>
    </AuthProvider>
  );
}
