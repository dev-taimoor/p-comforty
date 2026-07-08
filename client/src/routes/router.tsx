import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CaseListPage } from '@/features/case-list/CaseListPage';
import { CaseDetailPage } from '@/features/case-detail/CaseDetailPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'cases', element: <CaseListPage /> },
      { path: 'cases/:caseId', element: <CaseDetailPage /> },
    ],
  },
]);
