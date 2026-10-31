// ===== ADMIN DASHBOARD =====
// Connected to authenticated Express backend APIs:
//   1. Analytics - real database aggregation metrics & Recharts
//   2. Flats & Gates - manage apartments and society checkpoints
//   3. Accounts  - create resident & guard accounts, toggle activation, search

import { useState, useEffect, useCallback } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import {
  Home, TrendingUp, Clock, Users, ShoppingBag, Package, User,
  Wrench, HelpCircle, AlertTriangle, Activity, Loader2, Plus,
  ShieldCheck, Building2, UserPlus, Power, Lock, Eye, EyeOff,
  CheckCircle2, Phone, X, Search, Download, DoorOpen, Wifi, WifiOff,
} from 'lucide-react';
import { adminApi } from '@/api/admin.api';
import type { ApiUser, ApiFlat, ApiGate, ApiEntryLog, ApiSosAlert, ApiAnalytics } from '@/api/types';
import { ApiClientError } from '@/api/client';
import { useSocket } from '@/realtime/SocketProvider';
import {
  SOCKET_EVENTS,
  type SosTriggeredPayload,
  type SosStatusPayload,
  type VisitorVerifiedPayload,
} from '@/realtime/socketEvents';

interface Props {
  user: ApiUser;
  onBack: () => Promise<void> | void;
}

const categoryIcons: Record<string, typeof Home> = {
  'Food Delivery': ShoppingBag, Courier: Package, Guest: User,
  'Plumber/Maintenance': Wrench, Other: HelpCircle,
  Maid: Home, Milkman: Package, Driver: User, Cook: Home, Newspaper: Package,
};

type Tab = 'analytics' | 'flats' | 'accounts';

export default function AdminDashboard({ user, onBack }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('analytics');
  const [entries, setEntries] = useState<ApiEntryLog[]>([]);
  const [flats, setFlats] = useState<ApiFlat[]>([]);
  const [gates, setGates] = useState<ApiGate[]>([]);
  const [sosAlerts, setSosAlerts] = useState<ApiSosAlert[]>([]);
  const [accounts, setAccounts] = useState<ApiUser[]>([]);
  const [analytics, setAnalytics] = useState<ApiAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  // Real-time Socket.IO sync
  const { socket, isConnected } = useSocket();

  // Flat form state
  const [newWing, setNewWing] = useState('');
  const [newNumber, setNewNumber] = useState('');
  const [addingFlat, setAddingFlat] = useState(false);
  const [flatError, setFlatError] = useState('');

  // Gate form state
  const [newGateName, setNewGateName] = useState('');
  const [newGateCode, setNewGateCode] = useState('');
  const [newGateLocation, setNewGateLocation] = useState('');
  const [addingGate, setAddingGate] = useState(false);
  const [gateError, setGateError] = useState('');

  // Account form state
  const [newRole, setNewRole] = useState<'RESIDENT' | 'GUARD'>('RESIDENT');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newFlatId, setNewFlatId] = useState('');
  const [newGateIds, setNewGateIds] = useState<string[]>([]);
  const [addingAccount, setAddingAccount] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ApiUser[]>([]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [flatsData, gatesData, accsData, entriesData, sosData, statsData] = await Promise.all([
        adminApi.listFlats(),
        adminApi.listGates(),
        adminApi.listUsers(),
        adminApi.listEntries({ limit: 20 }),
        adminApi.listSos(),
        adminApi.getAnalytics(),
      ]);

      setFlats(flatsData);
      setGates(gatesData);
      setAccounts(accsData);
      setEntries(entriesData);
      setSosAlerts(sosData);
      setAnalytics(statsData);
    } catch (err: unknown) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time socket events for society admin
  useEffect(() => {
    if (!socket) return;

    const handleVisitorVerified = (_data: VisitorVerifiedPayload) => {
      adminApi.listEntries({ limit: 20 }).then(setEntries).catch(() => {});
      adminApi.getAnalytics().then(setAnalytics).catch(() => {});
    };

    const handleSosTriggered = (data: SosTriggeredPayload) => {
      setSosAlerts((prev) => [
        {
          id: data.alertId,
          residentId: {
            id: '',
            fullName: data.residentName,
            username: '',
            role: 'RESIDENT',
            isActive: true,
            flatId: { id: '', wing: data.wing, flatNumber: data.flatNumber },
          },
          status: 'OPEN',
          createdAt: data.createdAt,
          updatedAt: data.createdAt,
        },
        ...prev,
      ]);
    };

    const handleSosAck = (data: SosStatusPayload) => {
      setSosAlerts((prev) =>
        prev.map((a) => (a.id === data.alertId ? { ...a, status: 'ACKNOWLEDGED' } : a)),
      );
    };

    const handleSosResolved = (data: SosStatusPayload) => {
      setSosAlerts((prev) =>
        prev.map((a) => (a.id === data.alertId ? { ...a, status: 'RESOLVED' } : a)),
      );
    };

    socket.on(SOCKET_EVENTS.VISITOR_VERIFIED, handleVisitorVerified);
    socket.on(SOCKET_EVENTS.SOS_TRIGGERED, handleSosTriggered);
    socket.on(SOCKET_EVENTS.SOS_ACKNOWLEDGED, handleSosAck);
    socket.on(SOCKET_EVENTS.SOS_RESOLVED, handleSosResolved);

    return () => {
      socket.off(SOCKET_EVENTS.VISITOR_VERIFIED, handleVisitorVerified);
      socket.off(SOCKET_EVENTS.SOS_TRIGGERED, handleSosTriggered);
      socket.off(SOCKET_EVENTS.SOS_ACKNOWLEDGED, handleSosAck);
      socket.off(SOCKET_EVENTS.SOS_RESOLVED, handleSosResolved);
    };
  }, [socket]);

  const handleAddFlat = async () => {
    if (!newWing.trim() || !newNumber.trim()) return;
    setAddingFlat(true);
    setFlatError('');
    try {
      await adminApi.createFlat(newWing.trim(), newNumber.trim());
      setNewWing('');
      setNewNumber('');
      await loadData();
    } catch (err: unknown) {
      setFlatError(err instanceof ApiClientError ? err.message : 'Failed to add flat');
    } finally {
      setAddingFlat(false);
    }
  };

  const handleAddGate = async () => {
    if (!newGateName.trim() || !newGateCode.trim()) return;
    setAddingGate(true);
    setGateError('');
    try {
      await adminApi.createGate(newGateName.trim(), newGateCode.trim(), newGateLocation.trim());
      setNewGateName('');
      setNewGateCode('');
      setNewGateLocation('');
      await loadData();
    } catch (err: unknown) {
      setGateError(err instanceof ApiClientError ? err.message : 'Failed to add gate');
    } finally {
      setAddingGate(false);
    }
  };

  const handleCreateAccount = async () => {
    if (!newUsername.trim() || !newPassword.trim() || !newName.trim()) return;
    if (newRole === 'RESIDENT' && !newFlatId) return;
    if (newRole === 'GUARD' && newGateIds.length === 0) return;

    setAddingAccount(true);
    setAccountError('');
    setSuccessMsg('');

    try {
      const created = await adminApi.createUser({
        fullName: newName.trim(),
        username: newUsername.trim(),
        password: newPassword.trim(),
        role: newRole,
        phone: newPhone.trim(),
        email: newEmail.trim() || undefined,
        flatId: newRole === 'RESIDENT' ? newFlatId : undefined,
        assignedGateIds: newRole === 'GUARD' ? newGateIds : undefined,
      });

      setSuccessMsg(`Account created successfully! ${created.fullName} can now sign in with username "${created.username}".`);
      setTimeout(() => setSuccessMsg(''), 6000);

      // Reset form
      setNewUsername('');
      setNewPassword('');
      setNewName('');
      setNewPhone('');
      setNewEmail('');
      setNewFlatId('');
      setNewGateIds([]);
      await loadData();
    } catch (err: unknown) {
      setAccountError(err instanceof ApiClientError ? err.message : 'Failed to create account');
    } finally {
      setAddingAccount(false);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      await adminApi.setUserStatus(userId, !currentStatus);
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiClientError ? err.message : 'Failed to update user status');
    }
  };

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const results = await adminApi.listUsers({ search: q.trim() });
      setSearchResults(results);
    } catch (err) {
      console.error('Search failed:', err);
    }
  };

  const handleExportCsv = async () => {
    try {
      const csv = await adminApi.exportEntriesCsv();
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `atithi-entries-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      alert('Failed to export report');
    }
  };

  const stats = [
    { label: 'Entries Today', value: analytics?.totalToday ?? 0, icon: Activity, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Entries This Week', value: analytics?.totalWeek ?? 0, icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Peak Hour', value: analytics?.peakHour ?? '—', icon: Clock, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Top Category', value: analytics?.topCategory ?? '—', icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer">
              <Home className="w-5 h-5" />
              <span className="hidden sm:inline text-sm font-medium">Logout</span>
            </button>
            <div className="h-6 w-px bg-slate-200 hidden sm:block" />
            <div>
              <h1 className="font-semibold text-slate-900">{user.fullName}</h1>
              <p className="text-xs text-slate-500">Society Admin Panel</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`hidden sm:flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
              isConnected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
            }`}>
              {isConnected ? <Wifi className="w-3.5 h-3.5 text-emerald-600" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isConnected ? 'Real-Time Sync' : 'Polling'}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Activity className="w-5 h-5 text-emerald-500" />
              <span className="hidden sm:inline">MongoDB Connected</span>
            </div>
          </div>
        </div>
      </header>

      {/* Tab switcher */}
      <div className="max-w-6xl mx-auto px-4 pt-4">
        <div className="flex gap-1 bg-white rounded-xl p-1 border border-slate-200">
          {([
            { id: 'analytics', label: 'Analytics & Reports', icon: BarChart },
            { id: 'flats', label: 'Flats & Gates', icon: Building2 },
            { id: 'accounts', label: 'User Accounts', icon: Users },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 text-sm font-medium py-2 px-3 rounded-lg transition-colors cursor-pointer ${
                  activeTab === tab.id ? 'bg-[#111827] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 py-4 pb-20">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
          </div>
        ) : (
          <>
            {/* ===== Analytics Tab ===== */}
            {activeTab === 'analytics' && (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-slate-900">Society Gate Analytics</h2>
                  <button
                    onClick={handleExportCsv}
                    className="btn-outline flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV Report
                  </button>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                  {stats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <div key={stat.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                        <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${stat.bg} mb-3`}>
                          <Icon className={`w-5 h-5 ${stat.color}`} />
                        </div>
                        <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{stat.label}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <Clock className="w-5 h-5 text-orange-500" />
                      <h3 className="text-base font-semibold text-slate-900">Peak Visitor Hours</h3>
                    </div>
                    {analytics?.hourlyDistribution && analytics.hourlyDistribution.some((h) => h.entries > 0) ? (
                      <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={analytics.hourlyDistribution}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#94a3b8' }} interval={2} angle={-45} textAnchor="end" height={50} />
                          <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} />
                          <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                          <Bar dataKey="entries" fill="#f97316" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-sm text-slate-400 py-10 text-center">No entry data recorded yet</p>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <Users className="w-5 h-5 text-blue-500" />
                      <h3 className="text-base font-semibold text-slate-900">Entry Breakdown by Category</h3>
                    </div>
                    {analytics?.categoryDistribution && analytics.categoryDistribution.length > 0 ? (
                      <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                          <Pie
                            data={analytics.categoryDistribution}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            outerRadius={90}
                            innerRadius={40}
                            paddingAngle={2}
                          >
                            {analytics.categoryDistribution.map((entry, i) => (
                              <Cell key={i} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                          <Legend wrapperStyle={{ fontSize: '11px' }} iconType="circle" />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-sm text-slate-400 py-10 text-center">No entry categories recorded yet</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <h3 className="text-base font-semibold text-slate-900 mb-3">Recent Gate Entries</h3>
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {entries.map((entry) => {
                        const Icon = categoryIcons[entry.purpose || 'Guest'] || HelpCircle;
                        const res = typeof entry.residentId === 'object' && entry.residentId ? entry.residentId : null;
                        const flatInfo = res?.flatId && typeof res.flatId === 'object' ? `${res.flatId.wing}-${res.flatId.flatNumber}` : '';

                        return (
                          <div key={entry.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                            <div className="flex items-center justify-center w-9 h-9 rounded-lg shrink-0 bg-slate-200 text-slate-700">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-slate-900 text-sm truncate">{entry.visitorName}</p>
                                {entry.entryMethod === 'MANUAL_RETROSPECTIVE' && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider bg-[#1E3A5F] text-white uppercase">
                                    MANUAL ENTRY
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {entry.purpose || 'Guest'} {flatInfo ? `• Flat ${flatInfo}` : ''} • {entry.entryMethod === 'MANUAL_RETROSPECTIVE' ? 'Manual Retrospective' : entry.visitorType}
                              </p>
                              {entry.entryMethod === 'MANUAL_RETROSPECTIVE' && (
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  Guard: {typeof entry.guardId === 'object' && entry.guardId ? (entry.guardId.fullName || entry.guardId.username) : 'Guard'}
                                  {entry.manualEntryReason ? ` • Reason: ${entry.manualEntryReason}` : ''}
                                </p>
                              )}
                            </div>
                            <div className="text-xs text-slate-400 shrink-0">
                              {entry.entryAt ? new Date(entry.entryAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                            </div>
                          </div>
                        );
                      })}
                      {entries.length === 0 && <p className="text-sm text-slate-400 py-6 text-center">No entries yet</p>}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                      <h3 className="text-base font-semibold text-slate-900">SOS Incidents</h3>
                    </div>
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {sosAlerts.length > 0 ? (
                        sosAlerts.map((alert) => {
                          const res = alert.residentId;
                          const flat = res?.flatId && typeof res.flatId === 'object' ? `${res.flatId.wing}-${res.flatId.flatNumber}` : 'Flat';
                          return (
                            <div
                              key={alert.id}
                              className={`flex items-center gap-3 p-3 rounded-xl border ${
                                alert.status === 'OPEN' ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-100'
                              }`}
                            >
                              <div
                                className={`flex items-center justify-center w-9 h-9 rounded-lg shrink-0 ${
                                  alert.status === 'OPEN' ? 'bg-red-100 text-red-600' : 'bg-slate-200 text-slate-500'
                                }`}
                              >
                                <AlertTriangle className="w-4 h-4" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-slate-900 text-sm truncate">{flat} ({res?.fullName || 'Resident'})</p>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {alert.status} • {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-sm text-slate-400 py-6 text-center">No emergency SOS incidents</p>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ===== Flats & Gates Tab ===== */}
            {activeTab === 'flats' && (
              <div className="space-y-6">
                {/* Add Flat Section */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <Building2 className="w-5 h-5 text-slate-700" />
                    <h3 className="text-base font-semibold text-slate-900">Add Society Flat</h3>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Wing (e.g. A, B)"
                      value={newWing}
                      onChange={(e) => setNewWing(e.target.value)}
                      className="w-full sm:w-36 border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                    <input
                      type="text"
                      placeholder="Flat number (e.g. 101, 402)"
                      value={newNumber}
                      onChange={(e) => setNewNumber(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddFlat()}
                      className="flex-1 border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                    <button
                      onClick={handleAddFlat}
                      disabled={!newWing.trim() || !newNumber.trim() || addingFlat}
                      className="btn-primary flex items-center justify-center gap-2 font-medium px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                    >
                      {addingFlat ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                      Add Flat
                    </button>
                  </div>
                  {flatError && <p className="text-sm text-red-600 mt-2">{flatError}</p>}
                </div>

                {/* All Flats List */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="text-base font-semibold text-slate-900 mb-3">All Flats ({flats.length})</h3>
                  {flats.length === 0 ? (
                    <p className="text-sm text-slate-400 py-6 text-center">No flats configured yet.</p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                      {flats.map((flat) => {
                        const residentCount = Array.isArray(flat.residentIds) ? flat.residentIds.length : 0;
                        return (
                          <div key={flat.id} className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100">
                            <Building2 className="w-5 h-5 text-slate-400 shrink-0" />
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 text-sm">{flat.wing}-{flat.flatNumber}</p>
                              <p className="text-xs text-slate-400">{residentCount} resident{residentCount !== 1 ? 's' : ''}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Gates Section */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <DoorOpen className="w-5 h-5 text-slate-700" />
                    <h3 className="text-base font-semibold text-slate-900">Add Society Security Gate</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="Gate Name (e.g. Main North Gate)"
                      value={newGateName}
                      onChange={(e) => setNewGateName(e.target.value)}
                      className="border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                    <input
                      type="text"
                      placeholder="Code (e.g. GATE-1)"
                      value={newGateCode}
                      onChange={(e) => setNewGateCode(e.target.value)}
                      className="border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                    <input
                      type="text"
                      placeholder="Location description"
                      value={newGateLocation}
                      onChange={(e) => setNewGateLocation(e.target.value)}
                      className="border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                  </div>
                  <button
                    onClick={handleAddGate}
                    disabled={!newGateName.trim() || !newGateCode.trim() || addingGate}
                    className="btn-primary flex items-center justify-center gap-2 font-medium px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                  >
                    {addingGate ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    Add Gate
                  </button>
                  {gateError && <p className="text-sm text-red-600 mt-2">{gateError}</p>}

                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <h4 className="text-sm font-semibold text-slate-800 mb-3">Configured Security Gates ({gates.length})</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {gates.map((g) => (
                        <div key={g.id} className="p-3.5 rounded-xl border border-slate-200 bg-white">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-900 text-sm">{g.name}</span>
                            <span className="text-xs bg-slate-100 font-mono px-2 py-0.5 rounded text-slate-700">{g.code}</span>
                          </div>
                          {g.location && <p className="text-xs text-slate-500 mt-1">{g.location}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ===== Accounts Tab ===== */}
            {activeTab === 'accounts' && (
              <div className="space-y-6">
                {successMsg && (
                  <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-4 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-emerald-800">{successMsg}</p>
                    </div>
                    <button onClick={() => setSuccessMsg('')} className="text-emerald-400 hover:text-emerald-600 cursor-pointer">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Create Account Form */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <UserPlus className="w-5 h-5 text-slate-700" />
                    <h3 className="text-base font-semibold text-slate-900">Provision Society User Account</h3>
                  </div>
                  <p className="text-xs text-slate-500 mb-4">Create verified credentials for a Resident or Security Guard.</p>

                  <div className="flex gap-2 mb-4">
                    {(['RESIDENT', 'GUARD'] as const).map((r) => (
                      <button
                        key={r}
                        onClick={() => setNewRole(r)}
                        className={`flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg border transition-colors cursor-pointer ${
                          newRole === r ? 'bg-[#111827] text-white border-[#111827]' : 'bg-white text-slate-600 border-slate-200 hover:bg-[#F1F5F9]'
                        }`}
                      >
                        {r === 'RESIDENT' ? <Home className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                        {r === 'RESIDENT' ? 'Resident' : 'Security Guard'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Full Name (e.g. Ramesh Kumar)"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Username (e.g. ramesh101)"
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                      />
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Password (min 8 chars)"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full border border-slate-300 rounded-lg pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="tel"
                          placeholder="Phone number"
                          value={newPhone}
                          onChange={(e) => setNewPhone(e.target.value)}
                          className="w-full border border-slate-300 rounded-lg pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                        />
                      </div>
                      <input
                        type="email"
                        placeholder="Email (optional)"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                      />
                    </div>

                    {/* Role specific assignment */}
                    {newRole === 'RESIDENT' ? (
                      <div>
                        <label className="text-xs font-medium text-slate-500 mb-1.5 block">Assign Flat (Required)</label>
                        <select
                          value={newFlatId}
                          onChange={(e) => setNewFlatId(e.target.value)}
                          className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                        >
                          <option value="">Select a flat...</option>
                          {flats.map((f) => (
                            <option key={f.id} value={f.id}>
                              Wing {f.wing} - Flat {f.flatNumber}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="text-xs font-medium text-slate-500 mb-1.5 block">Assign Gate (Required for Guards)</label>
                        <select
                          value={newGateIds[0] || ''}
                          onChange={(e) => setNewGateIds(e.target.value ? [e.target.value] : [])}
                          className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                        >
                          <option value="">Select assigned gate...</option>
                          {gates.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name} ({g.code})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {accountError && <p className="text-sm text-red-600">{accountError}</p>}

                    <button
                      onClick={handleCreateAccount}
                      disabled={addingAccount || !newUsername.trim() || !newPassword.trim() || !newName.trim()}
                      className="btn-primary w-full flex items-center justify-center gap-2 font-medium py-2.5 rounded-lg transition-colors cursor-pointer"
                    >
                      {addingAccount ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                      Create Account
                    </button>
                  </div>
                </div>

                {/* Account Search */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <Search className="w-5 h-5 text-slate-700" />
                    <h3 className="text-base font-semibold text-slate-900">Search Accounts</h3>
                  </div>
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search users by name, username, or phone..."
                      value={searchQuery}
                      onChange={(e) => handleSearch(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                  </div>

                  {searchQuery.trim() && (
                    <div className="space-y-2 max-h-60 overflow-y-auto mb-4">
                      {searchResults.length === 0 ? (
                        <p className="text-sm text-slate-400 py-3 text-center">No users found.</p>
                      ) : (
                        searchResults.map((u) => (
                          <div key={u.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                            <div>
                              <p className="font-medium text-slate-900 text-sm">{u.fullName} ({u.username})</p>
                              <p className="text-xs text-slate-500">{u.role} {u.phone ? `• ${u.phone}` : ''}</p>
                            </div>
                            <span className={`text-xs px-2 py-0.5 rounded font-medium ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                              {u.isActive ? 'Active' : 'Deactivated'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* All Accounts Listing */}
                  <h4 className="text-sm font-semibold text-slate-900 mt-4 mb-3">All Accounts ({accounts.length})</h4>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {accounts.map((acc) => {
                      const flatInfo = acc.flatId && typeof acc.flatId === 'object' ? `${acc.flatId.wing}-${acc.flatId.flatNumber}` : null;
                      return (
                        <div
                          key={acc.id}
                          className={`flex items-center gap-3 p-3.5 rounded-xl border ${
                            acc.isActive ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-60'
                          }`}
                        >
                          <div
                            className={`flex items-center justify-center w-10 h-10 rounded-lg shrink-0 ${
                              acc.role === 'ADMIN'
                                ? 'bg-purple-100 text-purple-700'
                                : acc.role === 'GUARD'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            <ShieldCheck className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-slate-900 text-sm truncate">{acc.fullName}</p>
                            <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                              <span>@{acc.username}</span>
                              <span>•</span>
                              <span className="capitalize">{acc.role.toLowerCase()}</span>
                              {acc.phone && (
                                <>
                                  <span>•</span>
                                  <span>{acc.phone}</span>
                                </>
                              )}
                              {flatInfo && (
                                <>
                                  <span>•</span>
                                  <span>Flat {flatInfo}</span>
                                </>
                              )}
                            </div>
                          </div>
                          {acc.role !== 'ADMIN' && (
                            <button
                              onClick={() => handleToggleUserStatus(acc.id, acc.isActive)}
                              className="btn-outline flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                            >
                              <Power className="w-3 h-3" />
                              {acc.isActive ? 'Active' : 'Disabled'}
                            </button>
                          )}
                          {acc.role === 'ADMIN' && (
                            <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-1 rounded-lg">
                              Primary Admin
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
