import React, { useState, useEffect } from 'react';
import { Radio, Search, RotateCw, CheckCircle2, XCircle, AlertCircle, Copy, Check, Clock, Trash2 } from 'lucide-react';
import { NumberAllocation, OtpLog, ServiceAccess } from '../types';

interface GetNumberPanelProps {
  services: ServiceAccess[];
  loadingServices: boolean;
  onRefreshServices: () => void;
  successOtps: OtpLog[];
  refreshOtps: () => void;
}

export default function GetNumberPanel({
  services,
  loadingServices,
  onRefreshServices,
  successOtps,
  refreshOtps,
}: GetNumberPanelProps) {
  // Input range and state
  const [numberRange, setNumberRange] = useState('22501XXX');
  const [isNationalFormat, setIsNationalFormat] = useState(true);
  const [isRemovePlus, setIsRemovePlus] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Allocated numbers list
  const [allocatedList, setAllocatedList] = useState<NumberAllocation[]>([]);
  const [loadingAlloc, setLoadingAlloc] = useState(false);
  const [allocError, setAllocError] = useState<string | null>(null);

  // Copy state helper
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Poll for allocated list and OTPs
  const fetchAllocatedList = async () => {
    try {
      const res = await fetch('/api/local-numbers');
      const data = await res.json();
      if (data.status === 'success') {
        setAllocatedList(data.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchAllocatedList();
    const interval = setInterval(() => {
      fetchAllocatedList();
      refreshOtps();
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 1500);
  };

  // Trigger allocation
  const handleAllocate = async (ridToUse?: string) => {
    // We clean the range input digits (no XXX), or use the specific range ID passed
    const rid = ridToUse || numberRange.replace(/X/gi, '').replace('#', '').trim();
    if (!rid) {
      setAllocError('Please enter a valid range prefix or click a service tag');
      return;
    }

    setLoadingAlloc(true);
    setAllocError(null);
    try {
      const res = await fetch('/api/getnum', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rid }),
      });
      const data = await res.json();
      if (data.meta && data.meta.code === 200) {
        // Success
        await fetchAllocatedList();
      } else {
        setAllocError(data.message || 'No number available for this range right now');
      }
    } catch (err: any) {
      setAllocError(err.message || 'Network error allocating number');
    } finally {
      setLoadingAlloc(false);
    }
  };

  const handleRemoveNumber = async (num: string) => {
    try {
      await fetch('/api/local-numbers/expire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number: num }),
      });
      await fetchAllocatedList();
    } catch (e) {
      console.error(e);
    }
  };

  // Filter services by search query
  const filteredServices = services.filter(svc =>
    svc.sid.toLowerCase().includes(searchQuery.toLowerCase()) ||
    svc.ranges.some(r => r.includes(searchQuery))
  );

  // Success rate calculated from OTP logs
  const totalAllocated = allocatedList.length;
  const successCount = allocatedList.filter(num => num.last_otp !== null).length;
  const successRate = totalAllocated > 0 ? ((successCount / totalAllocated) * 100).toFixed(1) : '0.0';

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-emerald-400 font-mono text-xs uppercase tracking-widest block mb-1">
            Dialer Panel
          </span>
          <h2 className="text-3xl font-sans font-bold tracking-tight text-slate-100 flex items-center gap-2">
            <Radio className="w-8 h-8 text-emerald-400 animate-pulse" />
            Get Number
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Allocate numbers from a prefix range and watch incoming OTPs in real-time.
          </p>
        </div>
        <button
          onClick={() => {
            onRefreshServices();
            refreshOtps();
            fetchAllocatedList();
          }}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg text-sm font-medium transition"
        >
          <RotateCw className="w-4 h-4" />
          Sync Live Data
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Range Input & Stats */}
        <div className="lg:col-span-2 space-y-6">
          {/* Enter Range Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl relative overflow-hidden">
            <h3 className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-4 block">
              Enter Number Range
            </h3>
            
            <div className="flex flex-col md:flex-row gap-4 items-stretch mb-4">
              <div className="relative flex-1">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-mono">#</span>
                <input
                  type="text"
                  value={numberRange}
                  onChange={(e) => setNumberRange(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500/80 rounded-lg py-3 pl-8 pr-4 font-mono text-slate-100 text-lg outline-none transition"
                  placeholder="e.g. 22501XXX"
                />
              </div>
              <button
                disabled={loadingAlloc}
                onClick={() => handleAllocate()}
                className="bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/40 text-slate-950 font-bold px-6 py-3 rounded-lg flex items-center justify-center gap-2 transition"
              >
                {loadingAlloc ? (
                  <>
                    <RotateCw className="w-4.5 h-4.5 animate-spin" />
                    Allocating...
                  </>
                ) : (
                  <>
                    <Radio className="w-4.5 h-4.5" />
                    Get Number
                  </>
                )}
              </button>
            </div>

            {/* Checkboxes */}
            <div className="flex flex-wrap gap-4 text-sm text-slate-400">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isNationalFormat}
                  onChange={(e) => setIsNationalFormat(e.target.checked)}
                  className="rounded border-slate-800 text-emerald-500 focus:ring-emerald-500 bg-slate-950"
                />
                National Format
              </label>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isRemovePlus}
                  onChange={(e) => setIsRemovePlus(e.target.checked)}
                  className="rounded border-slate-800 text-emerald-500 focus:ring-emerald-500 bg-slate-950"
                />
                Remove (+)
              </label>
            </div>

            {allocError && (
              <div className="mt-4 p-3 bg-red-950/40 border border-red-900/50 rounded-lg text-red-400 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{allocError}</span>
              </div>
            )}
          </div>

          {/* Table: Active Allocated Numbers */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-semibold text-slate-200">
                Your Allocated Numbers Monitor
              </h3>
              <span className="text-xs bg-slate-800 text-slate-400 px-2 py-1 rounded">
                {allocatedList.length} Active
              </span>
            </div>

            <div className="overflow-x-auto">
              {allocatedList.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  <Clock className="w-12 h-12 mx-auto mb-3 text-slate-700 animate-pulse" />
                  <p className="text-sm">No active allocations right now</p>
                  <p className="text-xs text-slate-600 mt-1">Enter a prefix range and click Get Number to start monitoring</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs font-mono text-slate-500 bg-slate-950/40 uppercase">
                      <th className="p-4">Number Info</th>
                      <th className="p-4">Operator / Country</th>
                      <th className="p-4">Latest OTP Received</th>
                      <th className="p-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allocatedList.map((num) => {
                      const displayNum = isRemovePlus ? num.no_plus_number : num.full_number;
                      return (
                        <tr key={num.full_number} className="border-b border-slate-800/80 hover:bg-slate-800/30 transition">
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-slate-200 text-base">{displayNum}</span>
                              <button
                                onClick={() => handleCopy(displayNum)}
                                className="text-slate-500 hover:text-emerald-400 transition"
                              >
                                {copiedText === displayNum ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono block mt-1">
                              Allocated: {new Date(num.allocated_at).toLocaleTimeString()}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="text-sm font-medium text-slate-300">{num.operator}</div>
                            <div className="text-xs text-slate-500">{num.country}</div>
                          </td>
                          <td className="p-4">
                            {num.last_otp ? (
                              <div className="bg-emerald-950/30 border border-emerald-900/40 text-emerald-400 px-3 py-1.5 rounded-lg text-sm font-mono flex items-center justify-between">
                                <span className="line-clamp-2">{num.last_otp}</span>
                                <button
                                  onClick={() => handleCopy(num.last_otp || '')}
                                  className="text-emerald-500/70 hover:text-emerald-400 ml-2"
                                >
                                  {copiedText === num.last_otp ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-500 font-mono italic flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 bg-yellow-500 rounded-full animate-ping" />
                                Listening for SMS...
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <button
                              onClick={() => handleRemoveNumber(num.full_number)}
                              className="text-slate-500 hover:text-red-400 p-2 transition rounded hover:bg-slate-800"
                              title="Delete monitor"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Services List & Stats Summary */}
        <div className="space-y-6">
          {/* Success Rate Stats */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl flex items-center justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-slate-500 block mb-1">
                Dialer Stats
              </span>
              <div className="text-3xl font-mono font-bold text-slate-100">{totalAllocated}</div>
              <span className="text-xs text-slate-400">Allocated numbers</span>
            </div>
            <div className="text-right">
              <span className="text-xs font-mono uppercase tracking-widest text-emerald-400 block mb-1">
                Success Rate
              </span>
              <div className="text-4xl font-mono font-extrabold text-emerald-400">{successRate}%</div>
              <span className="text-xs text-slate-400">{successCount} successful hits</span>
            </div>
          </div>

          {/* Services Range Search List */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col h-[400px]">
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-4 block">
              Search Prefix Ranges
            </h3>

            <div className="relative mb-4">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-9 pr-4 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-emerald-500/80 transition"
                placeholder="Search services or prefix range..."
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {loadingServices ? (
                <div className="text-center py-12 text-slate-600">
                  <RotateCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-500/50" />
                  <span className="text-xs">Loading active services...</span>
                </div>
              ) : filteredServices.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-600">
                  No ranges found for "{searchQuery}"
                </div>
              ) : (
                filteredServices.map((svc) => (
                  <div
                    key={svc.sid}
                    className="p-3 bg-slate-950 hover:bg-slate-850 border border-slate-800/80 rounded-lg transition group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-semibold text-slate-200 group-hover:text-emerald-400 transition">
                        {svc.sid}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {new Date(svc.last_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    {/* Range pills */}
                    <div className="flex flex-wrap gap-1">
                      {svc.ranges.slice(0, 3).map((rng, rIdx) => {
                        const cleanRng = rng.replace(/X/gi, '');
                        return (
                          <button
                            key={rIdx}
                            onClick={() => {
                              setNumberRange(rng);
                              handleAllocate(cleanRng);
                            }}
                            className="text-[10px] bg-slate-900 hover:bg-emerald-500 hover:text-slate-950 text-slate-400 font-mono px-2 py-0.5 rounded border border-slate-800 transition uppercase"
                            title={`Click to quick-allocate range ${rng}`}
                          >
                            {rng}
                          </button>
                        );
                      })}
                      {svc.ranges.length > 3 && (
                        <span className="text-[9px] text-slate-600 self-center font-mono pl-1">
                          +{svc.ranges.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
