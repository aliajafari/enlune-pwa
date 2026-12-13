import { createBrowserRouter, Navigate, RouterProvider, type RouteObject } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { AppModeProvider } from '@/lib/mode';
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
import { ConsultationPage } from '@/routes/doctor/ConsultationPage';
import { DoctorProfilePage } from '@/routes/doctor/DoctorProfilePage';
import { DoctorsPage } from '@/routes/doctor/DoctorsPage';
import { PartnerPage } from '@/routes/partner/PartnerPage';
import { ScreenLayout } from '@/routes/ScreenLayout';
import { HistoryPage } from '@/routes/history/HistoryPage';
import { DevicesPage } from '@/routes/me/DevicesPage';
import { EditProfilePage } from '@/routes/me/EditProfilePage';
import { MePage } from '@/routes/me/MePage';
import { NotificationsPage } from '@/routes/me/NotificationsPage';
import { CalendarPage } from '@/routes/calendar/CalendarPage';
import { TodayPage } from '@/routes/today/TodayPage';
import { OpenNotificationPage } from '@/routes/notifications/OpenNotificationPage';
import { InboxPage } from '@/routes/inbox/InboxPage';
import { FaqPage } from '@/routes/faq/FaqPage';
import { RecommendationsPage } from '@/routes/recommendations/RecommendationsPage';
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
          { path: 'doctor', element: <DoctorsPage /> },
          { path: 'me', element: <MePage /> },
        ],
      },
      { path: 'open-notification', element: <OpenNotificationPage /> },
      {
        // Pages pushed over the tabs, without the tab bar.
        element: <ScreenLayout />,
        children: [
          { path: 'me/edit', element: <EditProfilePage /> },
          { path: 'me/devices', element: <DevicesPage /> },
          { path: 'me/notifications', element: <NotificationsPage /> },
          { path: 'history', element: <HistoryPage /> },
          { path: 'inbox', element: <InboxPage /> },
          { path: 'faq', element: <FaqPage /> },
          { path: 'recommendations', element: <RecommendationsPage /> },
          { path: 'doctors/:id', element: <DoctorProfilePage /> },
          { path: 'consultation/:id', element: <ConsultationPage /> },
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
        <AppModeProvider>
          <AppShell>{children}</AppShell>
        </AppModeProvider>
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
