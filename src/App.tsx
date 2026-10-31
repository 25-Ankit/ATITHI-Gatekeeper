// ===== MAIN APP COMPONENT — ATITHI — THE GATEKEEPER =====
// Minimal animated brand intro & clean white role selection architecture
//   1. On first load, verifies session via GET /api/auth/me (in AuthProvider).
//   2. If not logged in, opens with Screen One: Animated Brand Intro.
//   3. On click/activation, transitions smoothly to Screen Two: Role Selection.
//   4. Role selection transitions to LoginScreen with all auth logic preserved.
//   5. Authenticated users route immediately to their server-verified dashboard.
//   6. Logout cleanses state and returns to role selection.

import { useState, useEffect } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import BrandIntro from './components/BrandIntro';
import RoleSelector, { type Role } from './components/RoleSelector';
import LoginScreen from './components/LoginScreen';
import ResidentDashboard from './components/ResidentDashboard';
import GuardDashboard from './components/GuardDashboard';
import AdminDashboard from './components/AdminDashboard';
import PrivacyPolicy from './components/PrivacyPolicy';
import TermsAndConditions from './components/TermsAndConditions';
import AtithiLogo from './components/brand/AtithiLogo';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './realtime/SocketProvider';
import { Loader2 } from 'lucide-react';
import type { ApiUser } from './api/types';

type PublicView = 'intro' | 'roles' | 'login' | 'privacy' | 'terms';

function MainApp() {
  const { user, role, loading, logout } = useAuth();
  const [publicView, setPublicView] = useState<PublicView>('intro');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);

  // Native Android hardware back-button handling
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let isSubscribed = true;
    const backListenerPromise = CapApp.addListener('backButton', () => {
      if (!isSubscribed) return;

      // 1. Authenticated dashboard: prevent accidental logout
      if (user && role) {
        if (window.history.state && window.history.length > 1) {
          window.history.back();
        } else {
          CapApp.minimizeApp().catch(() => {});
        }
        return;
      }

      // 2. Unauthenticated views: structured hierarchical navigation
      if (publicView === 'login' || publicView === 'privacy' || publicView === 'terms') {
        setPublicView('roles');
        return;
      }

      if (publicView === 'roles') {
        setPublicView('intro');
        return;
      }

      if (publicView === 'intro') {
        CapApp.exitApp();
        return;
      }
    });

    return () => {
      isSubscribed = false;
      backListenerPromise.then((handle) => handle.remove()).catch(() => {});
    };
  }, [user, role, publicView]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFFFF] text-[#17212B] flex flex-col items-center justify-center p-4">
        <div className="mb-5 animate-pulse">
          <AtithiLogo size="lg" theme="light" />
        </div>
        <Loader2 className="w-6 h-6 text-[#18865C] animate-spin mb-3" />
        <p className="text-xs text-[#667085] font-mono tracking-wider">
          Verifying session...
        </p>
      </div>
    );
  }

  // If user is authenticated, route directly to their verified server role dashboard
  if (user && role) {
    if (role === 'admin') {
      return <AdminDashboard user={user} onBack={logout} />;
    }
    if (role === 'resident') {
      return <ResidentDashboard user={user} onBack={logout} />;
    }
    if (role === 'guard') {
      return <GuardDashboard user={user} onBack={logout} />;
    }
  }

  // Screen One: Animated Brand Intro
  if (publicView === 'intro') {
    return <BrandIntro onEnter={() => setPublicView('roles')} />;
  }

  // Screen Two: Role Selection
  if (publicView === 'roles') {
    return (
      <RoleSelector
        onSelect={(r) => {
          setSelectedRole(r);
          setPublicView('login');
        }}
        onPrivacy={() => setPublicView('privacy')}
        onTerms={() => setPublicView('terms')}
        onReplayIntro={() => setPublicView('intro')}
      />
    );
  }

  // Screen Three: Redesigned Minimal Login
  if (publicView === 'login') {
    return (
      <LoginScreen
        selectedRole={selectedRole}
        onLogin={(_loggedInUser: ApiUser) => {
          // AuthContext automatically sets user state upon successful login
        }}
        onBack={() => setPublicView('roles')}
      />
    );
  }

  // Privacy Policy
  if (publicView === 'privacy') {
    return <PrivacyPolicy onBack={() => setPublicView('roles')} />;
  }

  // Terms and Conditions
  if (publicView === 'terms') {
    return <TermsAndConditions onBack={() => setPublicView('roles')} />;
  }

  return <BrandIntro onEnter={() => setPublicView('roles')} />;
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <MainApp />
      </SocketProvider>
    </AuthProvider>
  );
}
