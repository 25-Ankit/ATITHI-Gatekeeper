// ===== RESIDENT DASHBOARD =====
// Connected to authenticated Express backend APIs:
//   1. Gate Passes    - generate one-time 6-digit PIN passes, revoke active passes
//   2. Walk-in Approvals - review and approve/reject unexpected visitors in real-time
//   3. Daily Staff    - manage recurring passes for maids, drivers, etc.
//   4. Entry History  - full record of approved entries for the resident's flat
//   5. Emergency SOS  - trigger emergency SOS alerts to security guards

import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Trash2, AlertTriangle, Clock, CheckCircle2,
  Home, ShoppingBag, Package, User, Wrench, HelpCircle,
  Repeat, Loader2, UserCheck, ShieldAlert, Wifi, WifiOff, BellRing, X,
} from 'lucide-react';
import { residentApi } from '@/api/resident.api';
import type { ApiUser, ApiVisitorPass, ApiRecurringPass, ApiEntryLog } from '@/api/types';
import { ApiClientError } from '@/api/client';
import { useSocket } from '@/realtime/SocketProvider';
import {
  SOCKET_EVENTS,
  type VisitorVerifiedPayload,
  type VisitorManualEntryPayload,
  type WalkInRequestedPayload,
  type SosStatusPayload,
} from '@/realtime/socketEvents';

interface Props {
  user: ApiUser;
  onBack: () => Promise<void> | void;
}

const CATEGORIES = [
  'Food Delivery',
  'Courier',
  'Guest',
  'Plumber/Maintenance',
  'Other',
];

const RECURRING_CATEGORIES = [
  'Maid',
  'Milkman',
  'Driver',
  'Cook',
  'Newspaper',
  'Other',
];

const categoryIcons: Record<string, typeof Home> = {
  'Food Delivery': ShoppingBag, Courier: Package, Guest: User,
  'Plumber/Maintenance': Wrench, Other: HelpCircle,
  Maid: Home, Milkman: Package, Driver: User, Cook: Home, Newspaper: Package,
};

type ResidentTab = 'passes' | 'walkins' | 'recurring' | 'history';

export default function ResidentDashboard({ user, onBack }: Props) {
  const [activeTab, setActiveTab] = useState<ResidentTab>('passes');
  const [passes, setPasses] = useState<ApiVisitorPass[]>([]);
  const [walkIns, setWalkIns] = useState<ApiEntryLog[]>([]);
  const [recurringPasses, setRecurringPasses] = useState<ApiRecurringPass[]>([]);
  const [entries, setEntries] = useState<ApiEntryLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Pass generation form state
  const [visitorName, setVisitorName] = useState('');
  const [category, setCategory] = useState('Food Delivery');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [generating, setGenerating] = useState(false);
  const [passError, setPassError] = useState('');

  // Plaintext PIN display modal (displayed only once upon creation)
  const [createdPinData, setCreatedPinData] = useState<{ pin: string; visitorName: string } | null>(null);

  // Recurring staff form state
  const [recurringName, setRecurringName] = useState('');
  const [recurringCategory, setRecurringCategory] = useState('Maid');
  const [recurringPhone, setRecurringPhone] = useState('');
  const [addingRecurring, setAddingRecurring] = useState(false);
  const [recurringError, setRecurringError] = useState('');

  // SOS state
  const [sosSending, setSosSending] = useState(false);
  const [showSosConfirm, setShowSosConfirm] = useState(false);
  const [sosSuccess, setSosSuccess] = useState(false);

  // Real-time socket & toast state
  const { socket, isConnected } = useSocket();
  const [liveToast, setLiveToast] = useState<{
    id: string;
    title: string;
    message: string;
    type?: 'info' | 'alert' | 'sos';
  } | null>(null);

  const flatInfo = user.flatId && typeof user.flatId === 'object'
    ? `Wing ${user.flatId.wing} - Flat ${user.flatId.flatNumber}`
    : 'No flat assigned';

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [passesData, walkInsData, recurringData, entriesData] = await Promise.all([
        residentApi.listPasses(),
        residentApi.listWalkIns(),
        residentApi.listRecurringPasses(),
        residentApi.listEntries(),
      ]);

      setPasses(passesData);
      setWalkIns(walkInsData);
      setRecurringPasses(recurringData);
      setEntries(entriesData);
    } catch (err: unknown) {
      console.error('Failed to load resident data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time socket event subscription
  useEffect(() => {
    if (!socket) return;

    const handleVisitorVerified = (data: VisitorVerifiedPayload) => {
      setLiveToast({
        id: data.eventId,
        title: 'Visitor Entered Checkpoint',
        message: `${data.visitorName} (${data.purpose}) was verified at ${data.gateName}.`,
        type: 'info',
      });
      loadData();
    };

    const handleWalkInRequested = (data: WalkInRequestedPayload) => {
      setLiveToast({
        id: data.eventId,
        title: 'Unannounced Visitor at Gate',
        message: `${data.visitorName} is at ${data.gateName} awaiting your approval.`,
        type: 'alert',
      });
      setActiveTab('walkins');
      loadData();
    };

    const handleSosAck = (data: SosStatusPayload) => {
      setLiveToast({
        id: data.eventId,
        title: 'SOS Alert Acknowledged',
        message: `Security officer ${data.acknowledgedBy || 'on duty'} acknowledged your emergency. Help is on the way!`,
        type: 'sos',
      });
    };

    const handleSosResolved = (data: SosStatusPayload) => {
      setLiveToast({
        id: data.eventId,
        title: 'Emergency Alert Resolved',
        message: `Incident marked resolved by ${data.resolvedBy || 'Security'}.`,
        type: 'info',
      });
    };

    const handleManualEntryRecorded = (data: VisitorManualEntryPayload) => {
      setLiveToast({
        id: data.eventId,
        title: 'Retrospective Visitor Entry Logged',
        message: `${data.visitorName} (${data.purpose}) manual entry recorded by Guard ${data.guardName}. Reason: ${data.manualEntryReason}`,
        type: 'info',
      });
      loadData();
    };

    socket.on(SOCKET_EVENTS.VISITOR_VERIFIED, handleVisitorVerified);
    socket.on(SOCKET_EVENTS.WALKIN_REQUESTED, handleWalkInRequested);
    socket.on(SOCKET_EVENTS.SOS_ACKNOWLEDGED, handleSosAck);
    socket.on(SOCKET_EVENTS.SOS_RESOLVED, handleSosResolved);
    socket.on(SOCKET_EVENTS.VISITOR_MANUAL_ENTRY_RECORDED, handleManualEntryRecorded);

    return () => {
      socket.off(SOCKET_EVENTS.VISITOR_VERIFIED, handleVisitorVerified);
      socket.off(SOCKET_EVENTS.WALKIN_REQUESTED, handleWalkInRequested);
      socket.off(SOCKET_EVENTS.SOS_ACKNOWLEDGED, handleSosAck);
      socket.off(SOCKET_EVENTS.SOS_RESOLVED, handleSosResolved);
      socket.off(SOCKET_EVENTS.VISITOR_MANUAL_ENTRY_RECORDED, handleManualEntryRecorded);
    };
  }, [socket, loadData]);

  // Auto-dismiss live toast after 8 seconds
  useEffect(() => {
    if (!liveToast) return;
    const timer = setTimeout(() => setLiveToast(null), 8000);
    return () => clearTimeout(timer);
  }, [liveToast]);

  const handleGeneratePass = async () => {
    if (!visitorName.trim()) return;
    setGenerating(true);
    setPassError('');

    try {
      const result = await residentApi.createPass({
        visitorName: visitorName.trim(),
        visitorPhone: visitorPhone.trim() || undefined,
        purpose: category,
      });

      // Display the PIN to the resident once
      setCreatedPinData({
        pin: result.pin,
        visitorName: result.visitorName,
      });

      setVisitorName('');
      setVisitorPhone('');
      await loadData();
    } catch (err: unknown) {
      setPassError(err instanceof ApiClientError ? err.message : 'Failed to generate pass');
    } finally {
      setGenerating(false);
    }
  };

  const handleRevokePass = async (passId: string) => {
    if (!confirm('Are you sure you want to revoke this pass? The visitor will not be granted entry.')) return;
    try {
      await residentApi.revokePass(passId);
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiClientError ? err.message : 'Failed to revoke pass');
    }
  };

  const handleApproveWalkIn = async (requestId: string) => {
    try {
      await residentApi.approveWalkIn(requestId);
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiClientError ? err.message : 'Failed to approve walk-in');
    }
  };

  const handleRejectWalkIn = async (requestId: string) => {
    const reason = prompt('Optional rejection reason (e.g. Busy / Not expecting guests):') || '';
    try {
      await residentApi.rejectWalkIn(requestId, reason);
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiClientError ? err.message : 'Failed to reject walk-in');
    }
  };

  const handleAddRecurring = async () => {
    if (!recurringName.trim()) return;
    setAddingRecurring(true);
    setRecurringError('');

    try {
      await residentApi.createRecurringPass({
        staffName: recurringName.trim(),
        staffType: recurringCategory,
        phone: recurringPhone.trim() || undefined,
      });
      setRecurringName('');
      setRecurringPhone('');
      await loadData();
    } catch (err: unknown) {
      setRecurringError(err instanceof ApiClientError ? err.message : 'Failed to create staff pass');
    } finally {
      setAddingRecurring(false);
    }
  };

  const handleToggleRecurringStatus = async (passId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await residentApi.setRecurringPassStatus(passId, nextStatus);
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiClientError ? err.message : 'Failed to update status');
    }
  };

  const handleSos = async () => {
    setSosSending(true);
    try {
      await residentApi.triggerSos();
      setSosSuccess(true);
      setShowSosConfirm(false);
      setTimeout(() => setSosSuccess(false), 6000);
    } catch (err: unknown) {
      alert(err instanceof ApiClientError ? err.message : 'Failed to send SOS');
    } finally {
      setSosSending(false);
    }
  };

  const pendingWalkInsCount = walkIns.filter((w) => w.decision === 'PENDING').length;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={onBack} className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors shrink-0 cursor-pointer">
              <Home className="w-5 h-5" />
              <span className="hidden sm:inline text-sm font-medium">Logout</span>
            </button>
            <div className="h-6 w-px bg-slate-200 hidden sm:block" />
            <div className="min-w-0">
              <h1 className="font-semibold text-slate-900 truncate">{user.fullName}</h1>
              <p className="text-xs text-slate-500 truncate">{flatInfo}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`hidden sm:flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
              isConnected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
            }`}>
              {isConnected ? <Wifi className="w-3 h-3 text-emerald-600" /> : <WifiOff className="w-3 h-3" />}
              <span>{isConnected ? 'Real-Time Sync' : 'Polling'}</span>
            </div>
            <button
              onClick={() => setShowSosConfirm(true)}
              className="btn-primary flex items-center gap-1.5 text-sm font-semibold px-3.5 py-1.5 rounded-lg shadow-sm cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <span>SOS</span>
            </button>
          </div>
        </div>
      </header>

      {/* Live Push Notification Toast */}
      {liveToast && (
        <div className="max-w-5xl mx-auto px-4 pt-3">
          <div className={`p-4 rounded-xl border flex items-start gap-3 shadow-md animate-[fadeIn_0.2s_ease-out] ${
            liveToast.type === 'sos'
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : liveToast.type === 'alert'
              ? 'bg-blue-50 border-blue-300 text-blue-900'
              : 'bg-emerald-50 border-emerald-300 text-emerald-900'
          }`}>
            <BellRing className={`w-5 h-5 shrink-0 mt-0.5 ${
              liveToast.type === 'sos' ? 'text-amber-600' : liveToast.type === 'alert' ? 'text-blue-600' : 'text-emerald-600'
            }`} />
            <div className="flex-1">
              <h4 className="font-bold text-sm">{liveToast.title}</h4>
              <p className="text-xs mt-0.5">{liveToast.message}</p>
            </div>
            <button onClick={() => setLiveToast(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* SOS confirmation modal */}
      {showSosConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-xl">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Trigger Emergency SOS?</h3>
            <p className="text-sm text-slate-500 mt-1 mb-5">
              This will immediately notify all security guards on duty with your flat location ({flatInfo}).
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowSosConfirm(false)}
                className="btn-outline flex-1 py-2 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSos}
                disabled={sosSending}
                className="btn-primary flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {sosSending ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                    <span>Confirm SOS</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SOS Success Banner */}
      {sosSuccess && (
        <div className="max-w-5xl mx-auto px-4 pt-3">
          <div className="bg-red-50 border border-red-300 rounded-xl p-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600 animate-pulse shrink-0" />
            <p className="text-sm text-red-800 font-medium">
              Emergency alert broadcast to gate security checkpoints! Help is on the way.
            </p>
          </div>
        </div>
      )}

      {/* One-Time PIN Modal */}
      {createdPinData && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl animate-[fadeIn_0.2s_ease-out]">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Pass Created!</h3>
            <p className="text-xs text-slate-500 mt-1">
              Verbally share this 6-digit PIN with <strong>{createdPinData.visitorName}</strong>.
            </p>
            <div className="my-5 p-4 bg-slate-900 rounded-xl">
              <span className="text-4xl font-mono font-bold tracking-widest text-emerald-400">
                {createdPinData.pin}
              </span>
            </div>
            <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200 text-left">
              🔒 <strong>Security Notice:</strong> For privacy, this PIN is never stored in plaintext and cannot be shown again. It is valid for single use at the gate.
            </p>
            <button
              onClick={() => setCreatedPinData(null)}
              className="btn-primary mt-5 w-full py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="max-w-5xl mx-auto px-4 pt-4">
        <div className="flex gap-1 bg-white rounded-xl p-1 border border-slate-200 overflow-x-auto">
          {([
            { id: 'passes', label: 'Gate Passes', icon: Plus },
            { id: 'walkins', label: 'Walk-ins', icon: UserCheck, count: pendingWalkInsCount },
            { id: 'recurring', label: 'Daily Staff', icon: Repeat },
            { id: 'history', label: 'Visitor History', icon: Clock },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 text-sm font-medium py-2 px-3 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id ? 'bg-[#111827] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {'count' in tab && tab.count && tab.count > 0 ? (
                  <span className="ml-1 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
                    {tab.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 py-4 pb-20">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        ) : (
          <>
            {/* ===== Tab 1: Gate Passes ===== */}
            {activeTab === 'passes' && (
              <div className="space-y-6">
                {/* Create Pass Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="text-base font-semibold text-slate-900 mb-2">Pre-Approve a Visitor</h3>
                  <p className="text-xs text-slate-500 mb-4">Generate an encrypted 6-digit gate PIN for guests, deliveries, or cabs.</p>

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {CATEGORIES.map((cat) => {
                      const Icon = categoryIcons[cat] || HelpCircle;
                      return (
                        <button
                          key={cat}
                          onClick={() => setCategory(cat)}
                          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                            category === cat
                              ? 'bg-[#111827] text-white border-[#111827] shadow-xs'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-[#F1F5F9]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {cat}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <input
                      type="text"
                      placeholder="Visitor or Service Name (e.g. Swiggy, Amazon, Rahul)"
                      value={visitorName}
                      onChange={(e) => setVisitorName(e.target.value)}
                      className="border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                    <input
                      type="tel"
                      placeholder="Visitor Phone (optional)"
                      value={visitorPhone}
                      onChange={(e) => setVisitorPhone(e.target.value)}
                      className="border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                  </div>

                  {passError && <p className="text-sm text-red-600 mb-3">{passError}</p>}

                  <button
                    onClick={handleGeneratePass}
                    disabled={!visitorName.trim() || generating}
                    className="btn-primary w-full flex items-center justify-center gap-2 font-medium py-2.5 rounded-lg transition-colors cursor-pointer"
                  >
                    {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    Generate 6-Digit Gate PIN
                  </button>
                </div>

                {/* Active Passes List */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="text-base font-semibold text-slate-900 mb-3">Recent Passes ({passes.length})</h3>
                  {passes.length === 0 ? (
                    <p className="text-sm text-slate-400 py-8 text-center">No active passes. Generate one above!</p>
                  ) : (
                    <div className="space-y-3">
                      {passes.map((pass) => {
                        const Icon = categoryIcons[pass.purpose] || HelpCircle;
                        const isRevocable = pass.status === 'ACTIVE';

                        return (
                          <div
                            key={pass.id}
                            className={`flex items-center gap-3 p-3.5 rounded-xl border ${
                              pass.status === 'ACTIVE'
                                ? 'bg-white border-slate-200 shadow-xs'
                                : 'bg-slate-50 border-slate-200 opacity-60'
                            }`}
                          >
                            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                              <Icon className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className="font-semibold text-slate-900 text-sm truncate">{pass.visitorName}</h4>
                                <span
                                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                    pass.status === 'ACTIVE'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : pass.status === 'USED'
                                      ? 'bg-blue-100 text-blue-700'
                                      : 'bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  {pass.status}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {pass.purpose} • Valid until {new Date(pass.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            {isRevocable && (
                              <button
                                onClick={() => handleRevokePass(pass.id)}
                                title="Revoke Pass"
                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ===== Tab 2: Walk-In Requests ===== */}
            {activeTab === 'walkins' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h3 className="text-base font-semibold text-slate-900 mb-1">Gate Walk-In Approvals</h3>
                <p className="text-xs text-slate-500 mb-4">Security guards register unannounced visitors here. Approve or decline entry.</p>

                {walkIns.length === 0 ? (
                  <p className="text-sm text-slate-400 py-8 text-center">No pending walk-in requests at the gate.</p>
                ) : (
                  <div className="space-y-3">
                    {walkIns.map((walkIn) => (
                      <div key={walkIn.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-slate-900 text-sm">{walkIn.visitorName}</h4>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                walkIn.decision === 'PENDING'
                                  ? 'bg-amber-100 text-amber-700'
                                  : walkIn.decision === 'APPROVED'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {walkIn.decision}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Purpose: {walkIn.purpose} {walkIn.visitorPhone ? `• Phone: ${walkIn.visitorPhone}` : ''} • Requested at {new Date(walkIn.createdAt).toLocaleTimeString()}
                          </p>
                          {walkIn.rejectionReason && (
                            <p className="text-xs text-red-600 mt-0.5">Reason: {walkIn.rejectionReason}</p>
                          )}
                        </div>

                        {walkIn.decision === 'PENDING' && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => handleRejectWalkIn(walkIn.id)}
                              className="btn-outline px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                            >
                              Decline
                            </button>
                            <button
                              onClick={() => handleApproveWalkIn(walkIn.id)}
                              className="btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                            >
                              Approve Entry
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ===== Tab 3: Daily Staff Passes ===== */}
            {activeTab === 'recurring' && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="text-base font-semibold text-slate-900 mb-2">Register Domestic Staff</h3>
                  <p className="text-xs text-slate-500 mb-4">Provide daily access for maids, drivers, cooks, and service providers.</p>

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {RECURRING_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setRecurringCategory(cat)}
                        className={`text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                          recurringCategory === cat
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-[#F1F5F9]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <input
                      type="text"
                      placeholder="Staff Full Name (e.g. Kamla Bai)"
                      value={recurringName}
                      onChange={(e) => setRecurringName(e.target.value)}
                      className="border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                    <input
                      type="tel"
                      placeholder="Staff Phone (optional)"
                      value={recurringPhone}
                      onChange={(e) => setRecurringPhone(e.target.value)}
                      className="border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                  </div>

                  {recurringError && <p className="text-sm text-red-600 mb-3">{recurringError}</p>}

                  <button
                    onClick={handleAddRecurring}
                    disabled={!recurringName.trim() || addingRecurring}
                    className="btn-primary w-full flex items-center justify-center gap-2 font-medium py-2.5 rounded-lg transition-colors cursor-pointer"
                  >
                    {addingRecurring ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    Add Daily Staff Pass
                  </button>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="text-base font-semibold text-slate-900 mb-3">All Daily Staff ({recurringPasses.length})</h3>
                  {recurringPasses.length === 0 ? (
                    <p className="text-sm text-slate-400 py-8 text-center">No staff passes registered yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {recurringPasses.map((pass) => (
                        <div key={pass.id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                          <div>
                            <h4 className="font-semibold text-slate-900 text-sm">{pass.staffName}</h4>
                            <p className="text-xs text-slate-500">
                              {pass.staffType} {pass.phone ? `• ${pass.phone}` : ''} • Status: <span className="font-medium text-emerald-700">{pass.status}</span>
                            </p>
                          </div>
                          <button
                            onClick={() => handleToggleRecurringStatus(pass.id, pass.status)}
                            className="btn-outline text-xs px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer"
                          >
                            {pass.status === 'ACTIVE' ? 'Suspend Access' : 'Activate'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ===== Tab 4: Visitor History ===== */}
            {activeTab === 'history' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h3 className="text-base font-semibold text-slate-900 mb-3">Flat Entry History</h3>
                {entries.length === 0 ? (
                  <p className="text-sm text-slate-400 py-8 text-center">No entry records logged for this flat yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {entries.map((entry) => (
                      <div key={entry.id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-slate-900 text-sm">{entry.visitorName}</p>
                            {entry.entryMethod === 'MANUAL_RETROSPECTIVE' && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider bg-[#1E3A5F] text-white uppercase">
                                MANUAL ENTRY
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {entry.purpose || 'Guest'} • Type: {entry.entryMethod === 'MANUAL_RETROSPECTIVE' ? 'Manual Retrospective' : entry.visitorType}
                          </p>
                          {entry.entryMethod === 'MANUAL_RETROSPECTIVE' && entry.manualEntryReason && (
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              <span className="font-medium">Reason:</span> {entry.manualEntryReason}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">Approved</span>
                          <p className="text-xs text-slate-400 mt-1">
                            {entry.entryAt ? new Date(entry.entryAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
