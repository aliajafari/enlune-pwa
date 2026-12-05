import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useHealthDataConsent, useMeContext } from './queries';

/** The profiles one account can use: personal tracking or the doctor workspace. */
export type AppMode = 'user' | 'doctor';

const KEY = 'enlune.mode';

function readMode(): AppMode {
  try {
    return localStorage.getItem(KEY) === 'doctor' ? 'doctor' : 'user';
  } catch {
    return 'user';
  }
}

function writeMode(mode: AppMode) {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // Private mode or blocked storage: the choice lasts for this visit.
  }
}

/** Where the personal profile still needs the person: consent, then Setup, or null when done. */
export type PersonalStep = '/consent' | '/setup';

export function usePersonalSetup(): PersonalStep | null {
  const me = useMeContext();
  const consent = useHealthDataConsent();
  if (consent.data?.required) return '/consent';
  if (me.data && !me.data.profile.onboardingCompleted) return '/setup';
  return null;
}

type AppModeValue = {
  mode: AppMode;
  available: AppMode[];
  canSwitch: boolean;
  setMode: (mode: AppMode) => void;
};

const AppModeContext = createContext<AppModeValue>({
  mode: 'user',
  available: ['user'],
  canSwitch: false,
  setMode: () => {},
});

/**
 * Personal or doctor profile, remembered on this device. A doctor who has not set up the personal
 * profile opens the workspace until they pick personal (same rule as the mobile app).
 */
export function AppModeProvider({ children }: { children: React.ReactNode }) {
  const me = useMeContext();
  const doctor = me.data?.doctor.canEnterDoctorExperience ?? false;
  const personalPending = usePersonalSetup() !== null;
  const [stored, setStored] = useState<AppMode>(readMode);
  const [picked, setPicked] = useState(false);

  const setMode = useCallback((next: AppMode) => {
    setPicked(true);
    setStored(next);
    writeMode(next);
  }, []);

  const value = useMemo<AppModeValue>(() => {
    const available: AppMode[] = doctor ? ['user', 'doctor'] : ['user'];
    const chosen = available.includes(stored) ? stored : 'user';
    return {
      mode: doctor && personalPending && !picked ? 'doctor' : chosen,
      available,
      canSwitch: available.length > 1,
      setMode,
    };
  }, [doctor, personalPending, picked, stored, setMode]);
  return <AppModeContext.Provider value={value}>{children}</AppModeContext.Provider>;
}

export function useAppMode(): AppModeValue {
  return useContext(AppModeContext);
}
