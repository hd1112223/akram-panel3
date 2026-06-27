import React from 'react';
import { BarChart3, TrendingUp, Compass, Calendar, Radio } from 'lucide-react';
import { ServiceAccess } from '../types';

interface SummaryPanelProps {
  services: ServiceAccess[];
}

export default function SummaryPanel({ services }: SummaryPanelProps) {
  // Sort services by number of ranges
  const sortedServices = [...services].sort((a, b) => b.ranges.length - a.ranges.length);
  const totalPrefixes = services.reduce((acc, curr) => acc + curr.ranges.length, 0);

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-emerald-400 font-mono text-xs uppercase tracking-widest block mb-1">
            Analytics & Aggregates
          </span>
          <h2 className="text-3xl font-sans font-bold tracking-tight text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-8 h-8 text-emerald-400" />
            Service Summary
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Global service rankings and prefix availability.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Stat Cards */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-lg">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-mono uppercase block">Active Services</span>
            <div className="text-2xl font-bold text-slate-100 font-mono">{services.length}</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl flex items-center gap-4">
          <div className="p-3 bg-sky-500/10 text-sky-400 rounded-lg">
            <Radio className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-mono uppercase block">Total Available Prefixes</span>
            <div className="text-2xl font-bold text-slate-100 font-mono">{totalPrefixes}</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl flex items-center gap-4">
          <div className="p-3 bg-violet-500/10 text-violet-400 rounded-lg">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-mono uppercase block">Top Service</span>
            <div className="text-xl font-bold text-emerald-400 truncate max-w-[180px]">
              {sortedServices[0]?.sid || 'N/A'}
            </div>
          </div>
        </div>
      </div>

      {/* Ranks Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
        <h3 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <Calendar className="w-4.5 h-4.5 text-slate-400" />
          Global Service Hotness & Availability Rankings
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-mono text-slate-500 uppercase bg-slate-950/20">
                <th className="p-4">Rank</th>
                <th className="p-4">Service</th>
                <th className="p-4">Total Prefixes</th>
                <th className="p-4">Active Ranges List</th>
                <th className="p-4 text-right">Latest Activity</th>
              </tr>
            </thead>
            <tbody>
              {sortedServices.map((svc, index) => (
                <tr key={svc.sid} className="border-b border-slate-800/60 hover:bg-slate-850/20 transition">
                  <td className="p-4 font-mono font-bold text-slate-500 text-sm">
                    #{index + 1}
                  </td>
                  <td className="p-4 font-sans font-semibold text-slate-200 text-sm">
                    {svc.sid}
                  </td>
                  <td className="p-4 font-mono text-slate-300 text-sm font-semibold">
                    {svc.ranges.length}
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1 max-w-xl">
                      {svc.ranges.map((rng, rIdx) => (
                        <span key={rIdx} className="text-[10px] bg-slate-950 text-slate-400 font-mono px-1.5 py-0.5 rounded border border-slate-800/50 uppercase">
                          {rng}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-4 text-right font-mono text-xs text-slate-500">
                    {new Date(svc.last_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
