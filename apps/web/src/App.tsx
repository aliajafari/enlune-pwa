import { createBrowserRouter, Navigate, RouterProvider, type RouteObject } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { SessionProvider } from '@/lib/session';
import type { Services } from '@/lib/api';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { SignInPage } from '@/routes/SignInPage';
import { TabsLayout } from '@/routes/TabsLayout';
import { CalendarPage, DoctorPage, MePage, PartnerPage, TodayPage } from '@/routes/pages';
import { UpdatePrompt } from '@/pwa/UpdatePrompt';

export const routes: RouteObject[] = [
  { path: '/sign-in', element: <SignInPage /> },
  {
    element: <TabsLayout />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: 'partner', element: <PartnerPage /> },
      { path: 'doctor', element: <DoctorPage /> },
      { path: 'me', element: <MePage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
];

export function Providers({
  children,
  services,
}: {
  children: React.ReactNode;
  services?: Services;
}) {
  return (
    <ThemeProvider>
      <SessionProvider services={services}>
        <AppShell>{children}</AppShell>
      </SessionProvider>
    </ThemeProvider>
  );
}

export function App() {
  return (
    <Providers>
      <RouterProvider router={createBrowserRouter(routes)} />
      <UpdatePrompt />
    </Providers>
  );
}
