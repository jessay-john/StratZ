import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';

const Backtesting = lazy(() => import('@/pages/Backtesting'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const DataProviders = lazy(() => import('@/pages/DataProviders'));
const ForexMarkets = lazy(() => import('@/pages/ForexMarkets'));
const MarketAnalysis = lazy(() => import('@/pages/MarketAnalysis'));
const MultiTimeframe = lazy(() => import('@/pages/MultiTimeframe'));
const RiskManagement = lazy(() => import('@/pages/RiskManagement'));
const Settings = lazy(() => import('@/pages/Settings'));
const SMCAnalysis = lazy(() => import('@/pages/SMCAnalysis'));
const TradingJournal = lazy(() => import('@/pages/TradingJournal'));
const TradingSignals = lazy(() => import('@/pages/TradingSignals'));

function page(Page: ComponentType) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Page />
    </Suspense>
  );
}

export const routes = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: page(Dashboard) },
      { path: 'markets', element: page(ForexMarkets) },
      { path: 'analysis', element: page(MarketAnalysis) },
      { path: 'mtf', element: page(MultiTimeframe) },
      { path: 'smc', element: page(SMCAnalysis) },
      { path: 'signals', element: page(TradingSignals) },
      { path: 'risk', element: page(RiskManagement) },
      { path: 'backtesting', element: page(Backtesting) },
      { path: 'journal', element: page(TradingJournal) },
      { path: 'providers', element: page(DataProviders) },
      { path: 'settings', element: page(Settings) },
      { path: '*', element: <EmptyState title="Page not found" message="This page does not exist." /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
