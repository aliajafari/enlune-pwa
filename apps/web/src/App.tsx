import { createBrowserRouter, Navigate, RouterProvider, type RouteObject } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { SessionProvider } from '@/lib/session';
import type { Services } from '@/lib/api';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { SignInPage } from '@/routes/SignInPage';
import { Gate } from '@/routes/Gate';
import { CheckEmailPage } from '@/routes/auth/CheckEmailPage';
import { ForgotPasswordPage } from '@/routes/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/routes/auth/ResetPasswordPage';
import { SignUpPage } from '@/routes/auth/SignUpPage';
import { VerifyEmailPage } from '@/routes/auth/VerifyEmailPage';
import { ConsentPage } from '@/routes/onboarding/ConsentPage';
import { SetupPage } from '@/routes/onboarding/SetupPage';
import { TabsLayout } from '@/routes/TabsLayout';
import { DoctorPage, MePage, PartnerPage } from '@/routes/pages';
import { CalendarPage } from '@/routes/calendar/CalendarPage';
import { TodayPage } from '@/routes/today/TodayPage';
import { UpdatePrompt } from '@/pwa/UpdatePrompt';

export const routes: RouteObject[] = [
  {
    element: <Gate group="auth" />,
    children: [
      { path: '/sign-in', element: <SignInPage /> },
      { path: '/sign-up', element: <SignUpPage /> },
      { path: '/check-email', element: <CheckEmailPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  // Opened from email links, signed in or not.
  { path: '/verify-email', element: <VerifyEmailPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { element: <Gate group="consent" />, children: [{ path: '/consent', element: <ConsentPage /> }] },
  { element: <Gate group="onboarding" />, children: [{ path: '/setup', element: <SetupPage /> }] },
  {
    element: <Gate group="app" />,
    children: [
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
