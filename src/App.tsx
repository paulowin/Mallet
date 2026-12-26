import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { UpdateBanner } from './components/layout/UpdateBanner';
import { AuthProvider, useAuth } from './hooks/AuthProvider';
import { Goals } from './pages/Goals';
import { Home } from './pages/Home';
import { ImportPage } from './pages/ImportPage';
import { ImportRulesPage } from './pages/ImportRulesPage';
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
        <Route path="objectifs" element={<Goals />} />
        <Route path="plus" element={<More />} />
        <Route path="plus/depenses-fixes" element={<RecurringPage />} />
        <Route path="plus/import" element={<ImportPage />} />
        <Route path="plus/regles-import" element={<ImportRulesPage />} />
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
      <UpdateBanner />
    </AuthProvider>
  );
}
