import { Navigate, Outlet } from 'react-router';
import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { Splash } from '@/components/Splash';
import { PushBridge } from '@/lib/PushBridge';
import { resolveGate, type ContextState, type RouteGroup } from '@/lib/gate';
import { useHealthDataConsent, useMeContext } from '@/lib/queries';
import { useSession } from '@/lib/session';
import styles from '@/components/AuthScreen.module.css';

/** Layout route: renders its children only for users who belong in `group`. */
export function Gate({ group }: { group: RouteGroup }) {
  const { status } = useSession();
  const me = useMeContext();
  const consent = useHealthDataConsent();

  const context: ContextState =
    me.data && consent.data
      ? {
          state: 'ready',
          onboardingCompleted: me.data.profile.onboardingCompleted,
          consentRequired: consent.data.required,
          doctor: me.data.doctor.canEnterDoctorExperience,
        }
      : me.isError || consent.isError
        ? { state: 'error' }
        : { state: 'loading' };

  const decision = resolveGate(group, status, context);
  switch (decision.kind) {
    case 'splash':
      return <Splash />;
    case 'redirect':
      return <Navigate to={decision.to} replace />;
    case 'error':
      return (
        <AuthScreen centered>
          <h1 className={styles.title}>Can&apos;t reach Enlune</h1>
          <p className={styles.body}>Check your connection and try again.</p>
          <div className={styles.spacer} />
          <div className={styles.stretch}>
            <Button
              loading={me.isFetching || consent.isFetching}
              onClick={() => {
                if (me.isError) void me.refetch();
                if (consent.isError) void consent.refetch();
              }}
            >
              Try again
            </Button>
          </div>
        </AuthScreen>
      );
    default:
      return group === 'app' ? (
        <>
          <PushBridge />
          <Outlet />
        </>
      ) : (
        <Outlet />
      );
  }
}
