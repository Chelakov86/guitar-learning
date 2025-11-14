import { Navigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';

interface OnboardingGuardProps {
  children: React.ReactNode;
}

export default function OnboardingGuard({ children }: OnboardingGuardProps) {
  const { appState } = useAppContext();
  const location = useLocation();

  // If userProfile is null, redirect to onboarding
  if (appState.userProfile === null) {
    // Allow access to onboarding route itself
    if (location.pathname === '/onboarding') {
      return <>{children}</>;
    }
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}

