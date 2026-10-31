// ===== GUARD DASHBOARD =====
// Connected to authenticated Express backend APIs:
//   1. Enter 6-digit PIN to verify a visitor at assigned gate
//   2. Atomic entry logging & check-out
//   3. Register walk-in visitors with resident approval
//   4. Daily staff lookup & checkpoint entry
//   5. Respond to and resolve emergency SOS alerts

import { useState, useEffect, useCallback } from 'react';
import {
  Search, CheckCircle2, XCircle, AlertTriangle,
  Home, ShoppingBag, Package, User, Wrench, HelpCircle,
  Loader2, X, Repeat, LogOut, UserPlus, Wifi, WifiOff, BellRing,
  ClipboardList,
} from 'lucide-react';
import { guardApi } from '@/api/guard.api';
import { adminApi } from '@/api/admin.api';
import type { ApiUser, ApiEntryLog, ApiSosAlert, ApiRecurringPass, VerifyPassResponse } from '@/api/types';
import { ApiClientError } from '@/api/client';
import { useSocket } from '@/realtime/SocketProvider';
import {
  SOCKET_EVENTS,
  type SosTriggeredPayload,
  type SosStatusPayload,
  type WalkInDecidedPayload,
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

export default function GuardDashboard({ user, onBack }: Props) {
  // Assigned gates
  const assignedGates = Array.isArray(user.assignedGateIds) ? user.assignedGateIds : [];
  const initialGateId = typeof assignedGates[0] === 'object' && assignedGates[0] ? assignedGates[0].id : String(assignedGates[0] || '');
  const [selectedGateId, setSelectedGateId] = useState<string>(initialGateId);

  const [pinInput, setPinInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{
    success: boolean;
    message: string;
    visitor?: string;
    category?: string;
    flat?: string;
  } | null>(null);

  const [sosAlerts, setSosAlerts] = useState<ApiSosAlert[]>([]);
  const [recentEntries, setRecentEntries] = useState<ApiEntryLog[]>([]);
  const [sosFlash, setSosFlash] = useState(false);

  // Real-time socket & alert state
  const { socket, isConnected } = useSocket();
  const [liveWalkInAlert, setLiveWalkInAlert] = useState<{
    id: string;
    title: string;
    message: string;
    approved: boolean;
  } | null>(null);

  // Walk-in form state
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInPurpose, setWalkInPurpose] = useState('Walk-in visitor');
  const [walkInResidentId, setWalkInResidentId] = useState('');
  const [walkInResidents, setWalkInResidents] = useState<ApiUser[]>([]);
  const [submittingWalkIn, setSubmittingWalkIn] = useState(false);
  const [walkInMsg, setWalkInMsg] = useState('');

  // Retrospective manual entry modal state
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualPurpose, setManualPurpose] = useState('Guest');
  const [manualResidentId, setManualResidentId] = useState('');
  const [manualGateId, setManualGateId] = useState<string>(initialGateId);
  const [manualEntryDate, setManualEntryDate] = useState(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });
  const [manualEntryTime, setManualEntryTime] = useState(() => {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  });
  const [manualReason, setManualReason] = useState('Visitor entered before registration');
  const [manualExplanation, setManualExplanation] = useState('');
  const [submittingManual, setSubmittingManual] = useState(false);
  const [manualError, setManualError] = useState('');
  const [manualSuccessMsg, setManualSuccessMsg] = useState('');

  // Daily staff state
  const [staffQuery, setStaffQuery] = useState('');
  const [staffResults, setStaffResults] = useState<ApiRecurringPass[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sosData, entriesData] = await Promise.all([
        guardApi.listSos('OPEN'),
        guardApi.listEntries({ gateId: selectedGateId || undefined, limit: 20 }),
      ]);
      setSosAlerts(sosData);
      setRecentEntries(entriesData);
      if (sosData.length > 0) {
        setSosFlash(true);
      }
    } catch (err) {
      console.error('Guard data load error:', err);
    }
  }, [selectedGateId]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000); // Polling fallback for gate alerts
    return () => clearInterval(interval);
  }, [loadData]);

  // Real-time Socket.IO subscriptions
  useEffect(() => {
    if (!socket) return;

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
      setSosFlash(true);
      loadData();
    };

    const handleSosAck = (data: SosStatusPayload) => {
      setSosAlerts((prev) =>
        prev.map((a) => (a.id === data.alertId ? { ...a, status: 'ACKNOWLEDGED' } : a)),
      );
    };

    const handleSosResolved = (data: SosStatusPayload) => {
      setSosAlerts((prev) => prev.filter((a) => a.id !== data.alertId));
      setSosFlash(false);
      loadData();
    };

    const handleWalkInDecided = (data: WalkInDecidedPayload) => {
      setLiveWalkInAlert({
        id: data.eventId,
        title: `Walk-in ${data.decision}`,
        message: `Resident ${data.residentName} ${data.decision.toLowerCase()} entry for ${data.visitorName}.${
          data.rejectionReason ? ` Reason: ${data.rejectionReason}` : ''
        }`,
        approved: data.decision === 'APPROVED',
      });
      loadData();
    };

    const handleManualEntryRecorded = () => {
      loadData();
    };

    socket.on(SOCKET_EVENTS.SOS_TRIGGERED, handleSosTriggered);
    socket.on(SOCKET_EVENTS.SOS_ACKNOWLEDGED, handleSosAck);
    socket.on(SOCKET_EVENTS.SOS_RESOLVED, handleSosResolved);
    socket.on(SOCKET_EVENTS.WALKIN_DECIDED, handleWalkInDecided);
    socket.on(SOCKET_EVENTS.VISITOR_MANUAL_ENTRY_RECORDED, handleManualEntryRecorded);

    return () => {
      socket.off(SOCKET_EVENTS.SOS_TRIGGERED, handleSosTriggered);
      socket.off(SOCKET_EVENTS.SOS_ACKNOWLEDGED, handleSosAck);
      socket.off(SOCKET_EVENTS.SOS_RESOLVED, handleSosResolved);
      socket.off(SOCKET_EVENTS.WALKIN_DECIDED, handleWalkInDecided);
      socket.off(SOCKET_EVENTS.VISITOR_MANUAL_ENTRY_RECORDED, handleManualEntryRecorded);
    };
  }, [socket, loadData]);

  // Auto-dismiss walk-in decision toast after 8 seconds
  useEffect(() => {
    if (!liveWalkInAlert) return;
    const timer = setTimeout(() => setLiveWalkInAlert(null), 8000);
    return () => clearTimeout(timer);
  }, [liveWalkInAlert]);

  // Load residents for walk-in dropdown
  useEffect(() => {
    adminApi.listUsers({ role: 'RESIDENT', isActive: true })
      .then((res) => setWalkInResidents(res))
      .catch(() => {});
  }, []);

  const handleVerify = async () => {
    if (!pinInput.trim() || !selectedGateId) return;
    setVerifying(true);
    setVerifyResult(null);

    try {
      const res: VerifyPassResponse = await guardApi.verifyPass(pinInput.trim(), selectedGateId);
      setVerifyResult({
        success: true,
        message: 'Approved',
        visitor: res.pass.visitorName,
        category: res.pass.purpose,
        flat: res.resident?.flat || 'Flat',
      });
      setPinInput('');
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof ApiClientError ? err.message : 'Invalid PIN or verification failed';
      setVerifyResult({
        success: false,
        message: msg,
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleCheckOut = async (entryId: string) => {
    try {
      await guardApi.checkOut(entryId);
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiClientError ? err.message : 'Failed to record checkout');
    }
  };

  const handleAcknowledgeSos = async (alertId: string) => {
    try {
      await guardApi.acknowledgeSos(alertId);
      setSosFlash(false);
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiClientError ? err.message : 'Failed to acknowledge alert');
    }
  };

  const handleResolveSos = async (alertId: string) => {
    try {
      await guardApi.resolveSos(alertId);
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiClientError ? err.message : 'Failed to resolve alert');
    }
  };

  const handleCreateWalkIn = async () => {
    if (!walkInName.trim() || !walkInResidentId || !selectedGateId) return;
    setSubmittingWalkIn(true);
    setWalkInMsg('');

    try {
      await guardApi.createWalkIn({
        visitorName: walkInName.trim(),
        visitorPhone: walkInPhone.trim() || undefined,
        purpose: walkInPurpose.trim() || 'Visitor',
        residentId: walkInResidentId,
        gateId: selectedGateId,
      });

      setWalkInMsg('Walk-in request sent to resident! Waiting for approval.');
      setWalkInName('');
      setWalkInPhone('');
      setTimeout(() => {
        setShowWalkInModal(false);
        setWalkInMsg('');
      }, 3000);
      await loadData();
    } catch (err: unknown) {
      setWalkInMsg(err instanceof ApiClientError ? err.message : 'Failed to register walk-in');
    } finally {
      setSubmittingWalkIn(false);
    }
  };

  const handleCreateManualEntry = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setManualError('');
    setManualSuccessMsg('');

    if (!manualName.trim()) {
      setManualError('Visitor full name is required');
      return;
    }
    if (!manualPurpose.trim()) {
      setManualError('Purpose of visit is required');
      return;
    }
    if (!manualResidentId) {
      setManualError('Destination resident/flat is required');
      return;
    }
    const gateToUse = manualGateId || selectedGateId || initialGateId;
    if (!gateToUse) {
      setManualError('Gate checkpoint is required');
      return;
    }
    if (!manualEntryDate || !manualEntryTime) {
      setManualError('Actual entry date and time are required');
      return;
    }
    if (!manualReason) {
      setManualError('Reason for manual entry is required');
      return;
    }

    // Construct timestamp
    const [year, month, day] = manualEntryDate.split('-').map(Number);
    const [hours, minutes] = manualEntryTime.split(':').map(Number);
    const combinedDate = new Date(year, month - 1, day, hours, minutes);

    if (isNaN(combinedDate.getTime())) {
      setManualError('Invalid actual entry date or time');
      return;
    }

    if (combinedDate.getTime() > Date.now()) {
      setManualError('Actual entry time cannot be in the future');
      return;
    }

    const twentyFourHoursAgo = Date.now() - 24 * 60 * 60 * 1000;
    if (combinedDate.getTime() < twentyFourHoursAgo) {
      setManualError('Actual entry time cannot be older than 24 hours');
      return;
    }

    const targetResident = walkInResidents.find((r) => r.id === manualResidentId);
    const flatId = targetResident?.flatId && typeof targetResident.flatId === 'object'
      ? targetResident.flatId.id
      : (targetResident?.flatId as string | undefined);

    setSubmittingManual(true);
    try {
      await guardApi.createManualEntry({
        visitorName: manualName.trim(),
        visitorPhone: manualPhone.trim() || undefined,
        purpose: manualPurpose.trim(),
        residentId: manualResidentId,
        flatId: flatId || undefined,
        gateId: gateToUse,
        entryAt: combinedDate.toISOString(),
        manualEntryReason: manualReason,
        additionalExplanation: manualExplanation.trim() || undefined,
      });

      setManualSuccessMsg('Retrospective manual entry recorded successfully!');
      setManualName('');
      setManualPhone('');
      setManualPurpose('Guest');
      setManualResidentId('');
      setManualExplanation('');

      await loadData();

      setTimeout(() => {
        setShowManualModal(false);
        setManualSuccessMsg('');
      }, 1500);
    } catch (err: unknown) {
      setManualError(err instanceof ApiClientError ? err.message : 'Failed to record manual entry');
    } finally {
      setSubmittingManual(false);
    }
  };

  const handleSearchStaff = async (q: string) => {
    setStaffQuery(q);
    if (!q.trim()) {
      setStaffResults([]);
      return;
    }
    setLoadingStaff(true);
    try {
      const results = await guardApi.listRecurringPasses(q.trim());
      setStaffResults(results);
    } catch {
      setStaffResults([]);
    } finally {
      setLoadingStaff(false);
    }
  };

  const handleVerifyStaff = async (passId: string) => {
    if (!selectedGateId) return;
    try {
      const res = await guardApi.verifyRecurringPass(passId, selectedGateId);
      setVerifyResult({
        success: true,
        message: 'Approved (Daily Staff)',
        visitor: res.pass.staffName,
        category: res.pass.staffType,
        flat: res.resident?.flat || 'Flat',
      });
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiClientError ? err.message : 'Failed to verify staff pass');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header
        className={`sticky top-0 z-30 transition-colors duration-500 ${
          sosFlash ? 'bg-red-600 animate-pulse text-white' : 'bg-white border-b border-slate-200 text-slate-900'
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className={`flex items-center gap-2 transition-colors cursor-pointer ${
                sosFlash ? 'text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Home className="w-5 h-5" />
              <span className="hidden sm:inline text-sm font-medium">Logout</span>
            </button>
            <div className={`h-6 w-px ${sosFlash ? 'bg-white/30' : 'bg-slate-200'} hidden sm:block`} />
            <div>
              <h1 className="font-semibold text-sm sm:text-base">{user.fullName}</h1>
              <p className={`text-xs ${sosFlash ? 'text-white/80' : 'text-slate-500'}`}>Gate Security Checkpoint</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {assignedGates.length > 1 && (
              <select
                value={selectedGateId}
                onChange={(e) => setSelectedGateId(e.target.value)}
                className="text-xs bg-slate-100 border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium text-slate-700"
              >
                {assignedGates.map((g) => {
                  const id = typeof g === 'object' ? g.id : g;
                  const name = typeof g === 'object' ? `${g.name} (${g.code})` : `Gate ${g}`;
                  return <option key={id} value={id}>{name}</option>;
                })}
              </select>
            )}
            <div className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg ${
              sosFlash ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'
            }`}>
              {isConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isConnected ? 'Real-Time Sync' : 'Polling'}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Real-time Walk-in Decision Alert Toast */}
      {liveWalkInAlert && (
        <div className="max-w-5xl mx-auto px-4 pt-3">
          <div className={`p-4 rounded-xl border flex items-start gap-3 shadow-md animate-[fadeIn_0.2s_ease-out] ${
            liveWalkInAlert.approved
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}>
            <BellRing className={`w-5 h-5 shrink-0 mt-0.5 ${liveWalkInAlert.approved ? 'text-emerald-600' : 'text-red-600'}`} />
            <div className="flex-1">
              <h4 className="font-bold text-sm">{liveWalkInAlert.title}</h4>
              <p className="text-xs mt-0.5">{liveWalkInAlert.message}</p>
            </div>
            <button onClick={() => setLiveWalkInAlert(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Emergency SOS Banner */}
      {sosAlerts.length > 0 && (
        <div className="max-w-5xl mx-auto px-4 pt-3">
          <div className="bg-red-50 border-2 border-red-400 rounded-2xl p-4 shadow-lg">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-red-600 animate-pulse" />
              <h3 className="font-bold text-red-700 text-sm">
                {sosAlerts.length} ACTIVE EMERGENCY SOS ALERT{sosAlerts.length > 1 ? 'S' : ''}
              </h3>
            </div>
            <div className="space-y-2">
              {sosAlerts.map((alert) => {
                const res = alert.residentId;
                const flat = res?.flatId && typeof res.flatId === 'object' ? `${res.flatId.wing}-${res.flatId.flatNumber}` : 'Flat';
                return (
                  <div key={alert.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white rounded-xl p-3 border border-red-200">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-bold text-red-700 text-sm">Flat {flat} ({res?.fullName})</p>
                        <p className="text-xs text-slate-500">Phone: {res?.phone || 'No phone listed'} • {new Date(alert.createdAt).toLocaleTimeString()}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {alert.status === 'OPEN' && (
                        <button
                          onClick={() => handleAcknowledgeSos(alert.id)}
                          className="btn-primary flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                          Acknowledge
                        </button>
                      )}
                      <button
                        onClick={() => handleResolveSos(alert.id)}
                        className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        Resolve
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 py-4 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* PIN Verification Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-slate-900">Verify Visitor PIN</h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowWalkInModal(true)}
                  className="btn-secondary flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  title="Request real-time resident approval for a walk-in visitor"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Register Walk-in
                </button>
                <button
                  onClick={() => {
                    setManualError('');
                    setManualSuccessMsg('');
                    const now = new Date();
                    setManualEntryDate(now.toISOString().split('T')[0]);
                    setManualEntryTime(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
                    setManualGateId(selectedGateId || initialGateId);
                    setShowManualModal(true);
                  }}
                  className="btn-outline flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  title="Retrospectively record visitor who is already inside"
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  Manual Entry (Already Inside)
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit PIN"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                className="flex-1 border border-slate-300 rounded-lg px-3.5 py-2.5 text-xl font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              />
              <button
                onClick={handleVerify}
                disabled={pinInput.length !== 6 || verifying}
                className="btn-primary flex items-center gap-2 font-medium px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>Verify</span>
              </button>
            </div>

            {/* Verification Result Display */}
            {verifyResult && (
              <div
                className={`mt-4 p-4 rounded-xl border-2 animate-[fadeIn_0.2s_ease-out] ${
                  verifyResult.success ? 'bg-emerald-50 border-emerald-300' : 'bg-red-50 border-red-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex items-center justify-center w-10 h-10 rounded-lg shrink-0 ${
                      verifyResult.success ? 'bg-emerald-200 text-emerald-700' : 'bg-red-200 text-red-700'
                    }`}
                  >
                    {verifyResult.success ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    {verifyResult.success ? (
                      <>
                        <p className="font-bold text-lg text-emerald-800">Approved: {verifyResult.category}</p>
                        <p className="text-sm text-slate-700 mt-0.5">
                          <span className="font-semibold">{verifyResult.visitor}</span> for{' '}
                          <span className="font-semibold">{verifyResult.flat}</span>
                        </p>
                        <p className="text-xs text-emerald-600 mt-1">✓ Entry atomically logged</p>
                      </>
                    ) : (
                      <p className="font-semibold text-red-700">{verifyResult.message}</p>
                    )}
                  </div>
                  <button onClick={() => setVerifyResult(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Keypad */}
            <div className="mt-5 grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((key, i) =>
                key === '' ? (
                  <div key={i} />
                ) : (
                  <button
                    key={i}
                    onClick={() => {
                      if (key === '⌫') setPinInput((p) => p.slice(0, -1));
                      else if (pinInput.length < 6) setPinInput((p) => p + key);
                    }}
                    className="py-3 text-lg font-semibold rounded-xl border border-slate-200 bg-white hover:bg-[#F1F5F9] active:bg-[#E5E7EB] text-[#17212B] transition-colors cursor-pointer"
                  >
                    {key}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Daily Staff Lookup & Check-In */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Repeat className="w-5 h-5 text-[#1E3A5F]" />
              <h2 className="text-base font-semibold text-slate-900">Daily Staff Quick Check-In</h2>
            </div>
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search staff by name or phone..."
                value={staffQuery}
                onChange={(e) => handleSearchStaff(e.target.value)}
                className="w-full border border-slate-300 rounded-lg pl-10 pr-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              />
            </div>

            {loadingStaff && <p className="text-xs text-slate-400 text-center py-2">Searching...</p>}

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {staffResults.length === 0 && staffQuery.trim() && !loadingStaff ? (
                <p className="text-xs text-slate-400 py-4 text-center">No staff found matching "{staffQuery}".</p>
              ) : (
                staffResults.map((staff) => (
                  <div key={staff.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">{staff.staffName}</p>
                      <p className="text-xs text-slate-500">{staff.staffType} {staff.phone ? `• ${staff.phone}` : ''}</p>
                    </div>
                    <button
                      onClick={() => handleVerifyStaff(staff.id)}
                      className="btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors"
                    >
                      Check-In
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Gate Entries & Check-Out Card */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900 mb-3">Recent Gate Entries ({recentEntries.length})</h2>
            {recentEntries.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">No recent entries at this gate.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {recentEntries.map((entry) => {
                  const Icon = categoryIcons[entry.purpose || 'Guest'] || HelpCircle;
                  const res = typeof entry.residentId === 'object' && entry.residentId ? entry.residentId : null;
                  const flatInfo = res?.flatId && typeof res.flatId === 'object' ? `${res.flatId.wing}-${res.flatId.flatNumber}` : '';
                  const isInside = entry.exitAt === null && entry.decision === 'APPROVED';
                  const isManual = entry.entryMethod === 'MANUAL_RETROSPECTIVE';
                  const entryTimeStr = entry.entryAt ? new Date(entry.entryAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
                  const recordedTimeStr = entry.recordedAt ? new Date(entry.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (entry.createdAt ? new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');

                  return (
                    <div key={entry.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isManual ? 'bg-[#1E3A5F]/15 text-[#1E3A5F]' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {isManual ? <ClipboardList className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-slate-900 text-sm">{entry.visitorName}</p>
                            {isManual && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider bg-[#1E3A5F] text-white uppercase">
                                MANUAL ENTRY
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {entry.purpose || 'Guest'} {flatInfo ? `• Flat ${flatInfo}` : ''} • Entered: {entryTimeStr}
                            {isManual && recordedTimeStr && ` (Recorded: ${recordedTimeStr})`}
                          </p>
                          {isManual && entry.manualEntryReason && (
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              <span className="font-medium">Reason:</span> {entry.manualEntryReason}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isInside ? (
                          <button
                            onClick={() => handleCheckOut(entry.id)}
                            className="btn-primary flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            Check Out
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {entry.exitAt ? `Exited ${new Date(entry.exitAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : entry.decision}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Walk-in Modal */}
      {showWalkInModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-slate-900">Register Walk-in Visitor</h3>
              <button onClick={() => setShowWalkInModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                placeholder="Visitor Full Name"
                value={walkInName}
                onChange={(e) => setWalkInName(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="tel"
                placeholder="Visitor Phone (optional)"
                value={walkInPhone}
                onChange={(e) => setWalkInPhone(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                placeholder="Purpose (e.g. Courier, Handyman, Friend)"
                value={walkInPurpose}
                onChange={(e) => setWalkInPurpose(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">Visiting Flat & Resident</label>
                <select
                  value={walkInResidentId}
                  onChange={(e) => setWalkInResidentId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Resident...</option>
                  {walkInResidents.map((r) => {
                    const flat = r.flatId && typeof r.flatId === 'object' ? `${r.flatId.wing}-${r.flatId.flatNumber}` : 'Flat';
                    return (
                      <option key={r.id} value={r.id}>
                        {flat} - {r.fullName}
                      </option>
                    );
                  })}
                </select>
              </div>

              {walkInMsg && <p className="text-xs text-blue-600 bg-blue-50 p-2 rounded">{walkInMsg}</p>}

              <button
                onClick={handleCreateWalkIn}
                disabled={!walkInName.trim() || !walkInResidentId || submittingWalkIn}
                className="btn-secondary w-full mt-2 font-medium py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                {submittingWalkIn ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Request Resident Approval'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Retrospective Entry Modal */}
      {showManualModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl my-8">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#1E3A5F]/10 text-[#1E3A5F] flex items-center justify-center shrink-0">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Manual Entry (Already Inside)</h3>
                  <p className="text-xs text-slate-500">Record a visitor entry that has already occurred</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowManualModal(false);
                  setManualError('');
                }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateManualEntry} className="space-y-4">
              {/* Visitor Details */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Visitor Details</p>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Visitor Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Chandra"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1 block">Phone Number (optional)</label>
                    <input
                      type="tel"
                      placeholder="e.g. 9876543210"
                      value={manualPhone}
                      onChange={(e) => setManualPhone(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1 block">Purpose of Visit *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Guest, Courier, Plumber"
                      value={manualPurpose}
                      onChange={(e) => setManualPurpose(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                  </div>
                </div>
              </div>

              {/* Destination Details */}
              <div className="space-y-2 pt-1 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Destination</p>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Destination Resident & Flat *</label>
                  <select
                    required
                    value={manualResidentId}
                    onChange={(e) => setManualResidentId(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                  >
                    <option value="">Select Resident & Flat...</option>
                    {walkInResidents.map((r) => {
                      const flat = r.flatId && typeof r.flatId === 'object' ? `${r.flatId.wing}-${r.flatId.flatNumber}` : 'Flat';
                      return (
                        <option key={r.id} value={r.id}>
                          {flat} - {r.fullName} {r.phone ? `(${r.phone})` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Entry Timing and Gate */}
              <div className="space-y-2 pt-1 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Actual Entry Information</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1 block">Actual Entry Date *</label>
                    <div className="relative">
                      <input
                        type="date"
                        required
                        value={manualEntryDate}
                        onChange={(e) => setManualEntryDate(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1 block">Actual Entry Time *</label>
                    <div className="relative">
                      <input
                        type="time"
                        required
                        value={manualEntryTime}
                        onChange={(e) => setManualEntryTime(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Gate Checkpoint *</label>
                  {assignedGates.length > 1 ? (
                    <select
                      value={manualGateId}
                      onChange={(e) => setManualGateId(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    >
                      {assignedGates.map((g) => {
                        const id = typeof g === 'object' ? g.id : g;
                        const name = typeof g === 'object' ? `${g.name} (${g.code})` : `Gate ${g}`;
                        return <option key={id} value={id}>{name}</option>;
                      })}
                    </select>
                  ) : (
                    <div className="border border-slate-200 bg-slate-50 rounded-lg px-3.5 py-2 text-sm text-slate-700 font-medium">
                      {typeof assignedGates[0] === 'object' && assignedGates[0]
                        ? `${assignedGates[0].name} (${assignedGates[0].code})`
                        : `Gate Checkpoint (${initialGateId})`}
                    </div>
                  )}
                </div>
              </div>

              {/* Reason for Manual Entry */}
              <div className="space-y-2 pt-1 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Audit & Justification</p>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Reason for Manual Entry *</label>
                  <select
                    required
                    value={manualReason}
                    onChange={(e) => setManualReason(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                  >
                    <option value="Visitor entered before registration">Visitor entered before registration</option>
                    <option value="Emergency entry">Emergency entry</option>
                    <option value="System unavailable at arrival">System unavailable at arrival</option>
                    <option value="Guard missed the initial registration">Guard missed the initial registration</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Additional Explanation (optional)</label>
                  <textarea
                    rows={2}
                    placeholder="Provide additional details for society audit logs..."
                    value={manualExplanation}
                    onChange={(e) => setManualExplanation(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                  />
                </div>
              </div>

              {manualError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {manualError}
                </div>
              )}

              {manualSuccessMsg && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
                  ✓ {manualSuccessMsg}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowManualModal(false);
                    setManualError('');
                  }}
                  className="btn-outline flex-1 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingManual}
                  className="btn-primary flex-1 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
                >
                  {submittingManual ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Record Manual Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
