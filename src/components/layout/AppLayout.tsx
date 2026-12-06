import { Outlet } from 'react-router-dom';
import { DataProvider } from '../../hooks/DataProvider';
import { StatusBanner } from './StatusBanner';
import { TabBar } from './TabBar';

export function AppLayout() {
  return (
    <DataProvider>
      <StatusBanner />
      <main className="mx-auto max-w-md px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+6rem)]">
        <Outlet />
      </main>
      <TabBar />
    </DataProvider>
  );
}
