// ===== LOGIN SCREEN — ATITHI — THE GATEKEEPER =====
// Minimal white enterprise theme with brand green (#18865C)
// Connected strictly to authenticated Express backend APIs:
//   - POST /api/auth/login
//   - GET /api/csrf-token
//   - HTTP-only session cookie authentication

import { useState } from 'react';
import { User, Lock, Loader2, AlertCircle, ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import AtithiLogo from '@/components/brand/AtithiLogo';
import { useAuth } from '@/context/AuthContext';
import { ApiClientError } from '@/api/client';
import type { ApiUser } from '@/api/types';
import type { Role } from '@/components/RoleSelector';

interface Props {
  selectedRole?: Role | null;
  onLogin: (user: ApiUser) => void;
  onBack: () => void;
}

export default function LoginScreen({ selectedRole, onLogin, onBack }: Props) {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const roleLabels: Record<Role, string> = {
    admin: 'Society Admin',
    resident: 'Resident',
    guard: 'Security Guard',
  };

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) return;
    setLoading(true);
    setError('');

    try {
      const user = await login(username.trim(), password.trim());
      onLogin(user);
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        setError(err.message || 'Invalid username or password. Please verify credentials with your society admin.');
      } else {
        setError('Unable to connect to the server. Please check your network connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#17212B] flex flex-col justify-between p-4 sm:p-6 lg:p-8 animate-fade-in">
      {/* Top Bar with Back Button */}
      <header className="max-w-md w-full mx-auto flex items-center justify-between py-2">
        <button
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#667085] hover:text-[#17212B] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span>Change Role</span>
        </button>

        <AtithiLogo size="sm" theme="light" />
      </header>

      {/* Center Auth Card */}
      <main className="max-w-md w-full mx-auto my-auto py-8">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex justify-center mb-4">
            <AtithiLogo size="lg" theme="light" />
          </div>

          {selectedRole && (
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#F1F5F9] text-[#1E3A5F] border border-[#1E3A5F]/20 mb-3">
              {roleLabels[selectedRole]} Console
            </span>
          )}

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17212B] tracking-tight">
            Sign In
          </h1>
          <p className="text-xs sm:text-sm text-[#667085] mt-1.5">
            Secure access to your society management platform.
          </p>
        </div>

        {/* Login Form Container */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E5E7EB] p-6 sm:p-8 shadow-subtle space-y-5">
          {/* Username / Email */}
          <div>
            <label className="text-xs font-semibold text-[#17212B] mb-1.5 block">
              Username or Email
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#98A2B3]" />
              <input
                type="text"
                placeholder="Enter your username or email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                className="w-full bg-[#FFFFFF] border border-[#E5E7EB] focus:border-[#1E3A5F] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#17212B] placeholder-[#98A2B3] focus:outline-none focus:ring-1 focus:ring-[#1E3A5F] transition-all"
                autoComplete="username"
              />
            </div>
          </div>

          {/* Password with Show/Hide Toggle */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#17212B] block">
                Password
              </label>
              <span className="text-[11px] text-[#98A2B3]">Admin-allotted</span>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#98A2B3]" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                className="w-full bg-[#FFFFFF] border border-[#E5E7EB] focus:border-[#1E3A5F] rounded-xl pl-10 pr-10 py-2.5 text-sm text-[#17212B] placeholder-[#98A2B3] focus:outline-none focus:ring-1 focus:ring-[#1E3A5F] transition-all"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#98A2B3] hover:text-[#17212B] transition-colors p-1"
                title={showPassword ? 'Hide password' : 'Show password'}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Error Message Alert */}
          {error && (
            <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl p-3 animate-fade-in">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 leading-relaxed">{error}</p>
            </div>
          )}

          {/* Submit Button */}
          <button
            onClick={handleLogin}
            disabled={loading || !username.trim() || !password.trim()}
            className="btn-primary w-full flex items-center justify-center gap-2 font-bold py-3 rounded-xl transition-all cursor-pointer shadow-sm active:scale-[0.99]"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#FFFFFF]" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-[#FFFFFF]" />
                <span>Continue to Dashboard</span>
              </>
            )}
          </button>
        </div>

        {/* Administration Footnote */}
        <p className="text-center text-xs text-[#98A2B3] mt-5 leading-relaxed">
          Accounts are provisioned and allotted by your society administrator.
        </p>
      </main>

      {/* Bottom Footer Copyright */}
      <footer className="max-w-md w-full mx-auto text-center py-2 text-[11px] text-[#98A2B3]">
        &copy; {new Date().getFullYear()} ATITHI — THE GATEKEEPER &bull; Your Society. Your Security. Your Control.
      </footer>
    </div>
  );
}
