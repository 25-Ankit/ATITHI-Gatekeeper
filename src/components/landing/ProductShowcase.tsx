import { useState } from 'react';
import {
  Shield,
  Building,
  KeyRound,
  CheckCircle2,
  Clock,
  Sparkles,
  BarChart3,
  Users,
  DoorOpen,
  AlertTriangle,
  Repeat,
  Download,
} from 'lucide-react';

type RoleTab = 'admin' | 'resident' | 'guard';

export default function ProductShowcase() {
  const [activeTab, setActiveTab] = useState<RoleTab>('admin');

  return (
    <section id="showcase" className="relative py-24 sm:py-32 bg-[#08111F] border-t border-[#263449]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#101B2D] border border-[#263449] mb-4">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
              Application Architecture
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-50 tracking-tight">
            Three Dedicated Consoles.{' '}
            <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
              One Unified System.
            </span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-400 leading-relaxed">
            ATITHI — THE GATEKEEPER provides purpose-built interfaces tailored for Society Administrators,
            Residents, and On-Duty Security Guards.
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-12">
          <button
            onClick={() => setActiveTab('admin')}
            className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-sm font-bold transition-all duration-200 cursor-pointer ${
              activeTab === 'admin'
                ? 'bg-[#111827] text-white border border-[#1E3A5F] shadow-lg scale-[1.02]'
                : 'bg-[#101B2D] text-slate-400 hover:text-slate-200 border border-[#263449]'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>Administrator Console</span>
          </button>

          <button
            onClick={() => setActiveTab('resident')}
            className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-sm font-bold transition-all duration-200 cursor-pointer ${
              activeTab === 'resident'
                ? 'bg-[#111827] text-white border border-[#1E3A5F] shadow-lg scale-[1.02]'
                : 'bg-[#101B2D] text-slate-400 hover:text-slate-200 border border-[#263449]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Resident Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('guard')}
            className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-sm font-bold transition-all duration-200 cursor-pointer ${
              activeTab === 'guard'
                ? 'bg-[#111827] text-white border border-[#1E3A5F] shadow-lg scale-[1.02]'
                : 'bg-[#101B2D] text-slate-400 hover:text-slate-200 border border-[#263449]'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Security Guard Terminal</span>
          </button>
        </div>

        {/* Showcase Display Container */}
        <div className="relative rounded-3xl bg-[#101B2D] border border-[#263449] p-4 sm:p-8 shadow-2xl overflow-hidden">
          {/* Top Browser Bar */}
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#263449]">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-rose-500/80" />
              <div className="w-3 h-3 rounded-full bg-amber-500/80" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
              <span className="text-xs font-mono text-slate-400 ml-2 hidden sm:inline">
                https://atithi.society.internal/dashboard/{activeTab}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 bg-[#08111F] px-3 py-1 rounded-full border border-[#263449]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Real-Time WebSocket: CONNECTED</span>
            </div>
          </div>

          {/* TAB 1: ADMIN DASHBOARD PREVIEW */}
          {activeTab === 'admin' && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease-out]">
              {/* Header metrics bar */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-[#08111F] border border-[#263449]">
                  <p className="text-xs text-slate-400">Total Entries Today</p>
                  <p className="text-2xl font-black text-slate-50 mt-1">148</p>
                  <span className="text-[10px] text-emerald-400 font-medium">↑ +14% vs yesterday</span>
                </div>
                <div className="p-4 rounded-xl bg-[#08111F] border border-[#263449]">
                  <p className="text-xs text-slate-400">Active Visitors On-Site</p>
                  <p className="text-2xl font-black text-emerald-400 mt-1">19</p>
                  <span className="text-[10px] text-slate-400 font-mono">Inside premises</span>
                </div>
                <div className="p-4 rounded-xl bg-[#08111F] border border-[#263449]">
                  <p className="text-xs text-slate-400">Registered Society Flats</p>
                  <p className="text-2xl font-black text-slate-50 mt-1">120</p>
                  <span className="text-[10px] text-slate-400 font-mono">Wings A, B, C & D</span>
                </div>
                <div className="p-4 rounded-xl bg-[#08111F] border border-[#263449]">
                  <p className="text-xs text-slate-400">Active Gates / Guards</p>
                  <p className="text-2xl font-black text-sky-400 mt-1">3 / 6</p>
                  <span className="text-[10px] text-slate-400 font-mono">All check-points manned</span>
                </div>
              </div>

              {/* Sub-layout: Simulated Chart & Recent Entries */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Visual Chart Mockup */}
                <div className="lg:col-span-7 p-5 rounded-2xl bg-[#08111F] border border-[#263449] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-emerald-400" />
                        Visitor Traffic Breakdown (Hourly)
                      </h4>
                      <p className="text-xs text-slate-400">Aggregated database telemetry</p>
                    </div>
                    <button className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs cursor-pointer">
                      <Download className="w-3 h-3 text-sky-300" />
                      <span>Export CSV</span>
                    </button>
                  </div>

                  {/* Simulated Recharts Bar Chart UI */}
                  <div className="h-44 flex items-end justify-between gap-2 pt-6 px-2 border-b border-[#263449]">
                    {[
                      { time: '08:00', val: 35 },
                      { time: '10:00', val: 72 },
                      { time: '12:00', val: 95 },
                      { time: '14:00', val: 60 },
                      { time: '16:00', val: 80 },
                      { time: '18:00', val: 100 },
                      { time: '20:00', val: 45 },
                    ].map((col, idx) => (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                        <div
                          className="w-full rounded-t-md bg-gradient-to-t from-emerald-600 to-emerald-400"
                          style={{ height: `${col.val}%` }}
                        />
                        <span className="text-[10px] text-slate-400 font-mono">{col.time}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Food Delivery (42%)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-400" /> Guests (31%)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Courier (18%)
                    </span>
                  </div>
                </div>

                {/* Society Management & Admin Controls */}
                <div className="lg:col-span-5 p-5 rounded-2xl bg-[#08111F] border border-[#263449] space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                      <DoorOpen className="w-4 h-4 text-emerald-400" />
                      Checkpoints &amp; Wing Registry
                    </h4>
                    <span className="text-[10px] font-mono text-emerald-400">100% Configured</span>
                  </div>

                  <div className="space-y-2">
                    <div className="p-2.5 rounded-xl bg-[#101B2D] border border-[#263449] flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">Main North Gate (GATE-01)</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
                        Active • 2 Guards
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#101B2D] border border-[#263449] flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">South Service Gate (GATE-02)</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
                        Active • 2 Guards
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#101B2D] border border-[#263449] flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">East Pedestrian Gate (GATE-03)</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
                        Active • 2 Guards
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#263449] flex items-center justify-between text-xs">
                    <span className="text-slate-400">Admin User Accounts</span>
                    <span className="text-slate-200 font-semibold">1 Admin • 6 Guards • 120 Residents</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RESIDENT DASHBOARD PREVIEW */}
          {activeTab === 'resident' && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease-out]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Generate New Pass Panel */}
                <div className="lg:col-span-5 p-5 rounded-2xl bg-[#08111F] border border-[#263449] space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-emerald-400" />
                      Generate Visitor Pass
                    </h4>
                    <span className="text-[10px] font-mono text-emerald-400">Flat B-402</span>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] text-slate-400 font-medium block mb-1">Visitor Name</label>
                      <input
                        type="text"
                        readOnly
                        value="Vikram Sharma"
                        className="w-full px-3 py-2 rounded-lg bg-[#101B2D] border border-[#263449] text-xs text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 font-medium block mb-1">Category</label>
                      <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                        <span className="px-2 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-center font-medium">
                          Guest
                        </span>
                        <span className="px-2 py-1.5 rounded-lg bg-[#101B2D] border border-[#263449] text-slate-400 text-center">
                          Delivery
                        </span>
                        <span className="px-2 py-1.5 rounded-lg bg-[#101B2D] border border-[#263449] text-slate-400 text-center">
                          Cab
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#101B2D] border border-emerald-500/30 text-center space-y-1">
                      <span className="text-[10px] text-slate-400 uppercase font-mono">Issued Pass PIN</span>
                      <p className="text-2xl font-mono font-black text-emerald-400 tracking-[0.25em]">849 204</p>
                    </div>

                    <button className="btn-primary w-full py-2.5 rounded-xl font-bold text-xs cursor-pointer">
                      Share Pass with Visitor
                    </button>
                  </div>
                </div>

                {/* Active Passes & Daily Domestic Staff */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Emergency SOS Button Widget */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/40 to-[#08111F] border border-rose-500/40 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-sm font-bold text-rose-200">Emergency SOS Broadcast</h5>
                        <p className="text-xs text-rose-300/70">Dispatches audible emergency signal to all guard booths</p>
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold text-xs uppercase tracking-wider">
                      SOS Ready
                    </span>
                  </div>

                  {/* Daily Staff List */}
                  <div className="p-5 rounded-2xl bg-[#08111F] border border-[#263449] space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                        <Repeat className="w-4 h-4 text-emerald-400" />
                        Daily Staff Passes (Recurring)
                      </h4>
                      <span className="text-xs text-slate-400">3 Passes Active</span>
                    </div>

                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-[#101B2D] border border-[#263449] flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-slate-200">Sunita Devi (Maid / Housekeeping)</p>
                          <p className="text-[10px] text-slate-400">Code: 440-192 • Morning Slot</p>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
                          Checked-In 08:15 AM
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-[#101B2D] border border-[#263449] flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-slate-200">Mohan Yadav (Driver)</p>
                          <p className="text-[10px] text-slate-400">Code: 312-880 • Full Day</p>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
                          Verified Gate 01
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GUARD DASHBOARD PREVIEW */}
          {activeTab === 'guard' && (
            <div className="space-y-6 animate-[fadeIn_0.3s_ease-out]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* PIN Verification Console */}
                <div className="lg:col-span-6 p-5 rounded-2xl bg-[#08111F] border border-[#263449] space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-400" />
                      Gate 01 • Check-In Verification
                    </h4>
                    <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                      Duty Guard: Ramesh
                    </span>
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs text-slate-300 font-medium block">
                      Enter 6-Digit Visitor PIN
                    </label>
                    <div className="p-3 rounded-xl bg-[#101B2D] border border-emerald-500/40 text-center">
                      <span className="text-3xl font-mono font-black text-slate-50 tracking-[0.3em]">
                        849 204
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 space-y-1">
                      <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>VERIFIED &bull; ACCESS GRANTED</span>
                      </div>
                      <p className="text-xs text-slate-200">
                        Visitor: <span className="font-semibold">Vikram Sharma</span> &bull; Dest: <span className="text-sky-300 font-semibold">Flat B-402</span>
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        Boom Barrier 01 Opened &bull; Resident flat alerted
                      </p>
                    </div>

                    <button className="btn-primary w-full py-2.5 rounded-xl font-bold text-xs cursor-pointer">
                      Verify &amp; Lift Barrier
                    </button>
                  </div>
                </div>

                {/* Walk-in Registration & Recent Entries */}
                <div className="lg:col-span-6 p-5 rounded-2xl bg-[#08111F] border border-[#263449] space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-sky-400" />
                      Live Gate Log &amp; Check-Outs
                    </h4>
                    <span className="text-xs text-slate-400">Auto-Refreshes</span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="p-2.5 rounded-xl bg-[#101B2D] border border-[#263449] flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-slate-200">Swiggy Delivery (Rajesh K.)</p>
                        <p className="text-[10px] text-slate-400">Wing C • Flat 104 • In at 12:42 PM</p>
                      </div>
                      <button className="btn-secondary px-2.5 py-1 rounded-lg text-xs cursor-pointer">
                        Check-Out
                      </button>
                    </div>

                    <div className="p-2.5 rounded-xl bg-[#101B2D] border border-[#263449] flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-slate-200">Amazon Courier (Dinesh M.)</p>
                        <p className="text-[10px] text-slate-400">Wing A • Flat 501 • In at 12:35 PM</p>
                      </div>
                      <button className="btn-secondary px-2.5 py-1 rounded-lg text-xs cursor-pointer">
                        Check-Out
                      </button>
                    </div>

                    <div className="p-2.5 rounded-xl bg-[#101B2D] border border-[#263449] flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-slate-200">Plumber (Raju Sharma)</p>
                        <p className="text-[10px] text-slate-400">Wing B • Flat 202 • In at 11:50 AM</p>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-mono">
                        Checked Out
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
