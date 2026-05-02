import { useState, useEffect } from 'react';
import Navigation from './components/Navigation';
import EmptyState from './components/EmptyState';
import Dashboard from './pages/Dashboard';
import BalanceSheet from './pages/BalanceSheet';
import Advisor from './pages/Advisor';
import Tools from './pages/Tools';
import { useFinanceData } from './hooks/useFinanceData';

function readRoute() {
  const params = new URLSearchParams(window.location.search);
  return { page: params.get('page') || 'dashboard' };
}

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const finance = useFinanceData();

  useEffect(() => {
    const onPop = () => setRoute(readRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (page) => {
    setRoute({ page });
    const url = new URL(window.location);
    url.searchParams.set('page', page);
    window.history.pushState({}, '', url);
  };

  if (finance.loading) {
    return <div className="p-12 text-sm text-ink-3">Loading…</div>;
  }
  if (finance.error) {
    return (
      <div className="p-12 text-sm text-accent-rose">
        Failed to load data: {finance.error.message}
      </div>
    );
  }
  if (finance.isEmpty) {
    return <EmptyState />;
  }

  const profileName = finance.data?.profile?.name || null;

  let page;
  switch (route.page) {
    case 'balance-sheet': page = <BalanceSheet data={finance.data} />; break;
    case 'advisor': page = <Advisor data={finance.data} />; break;
    case 'tools': page = <Tools data={finance.data} onChange={finance.refresh} />; break;
    default: page = <Dashboard data={finance.data} onNavigate={navigate} />;
  }

  return (
    <>
      <Navigation currentPage={route.page} onNavigate={navigate} profileName={profileName} />
      {page}
    </>
  );
}
