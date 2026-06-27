import React, { useState, useEffect } from 'react';
import { Radio, Search, Terminal, RotateCw, Copy, Check, Clock } from 'lucide-react';
import { ConsoleHit } from '../types';

interface ConsolePanelProps {
  consoleHits: ConsoleHit[];
  loadingHits: boolean;
  onRefreshHits: () => void;
}

export default function ConsolePanel({ consoleHits, loadingHits, onRefreshHits }: ConsolePanelProps) {
  const [search, setSearch] = useState('');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  useEffect(() => {
    onRefreshHits();
    const interval = setInterval(onRefreshHits, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 1500);
  };

  const filteredHits = consoleHits.filter(hit =>
    hit.sid.toLowerCase().includes(search.toLowerCase()) ||
    hit.message.toLowerCase().includes(search.toLowerCase()) ||
    hit.range.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-emerald-400 font-mono text-xs uppercase tracking-widest block mb-1">
            Realtime Ticker
          </span>
          <h2 className="text-3xl font-sans font-bold tracking-tight text-slate-100 flex items-center gap-2">
            <Terminal className="w-8 h-8 text-emerald-400" />
            Global Console Feed
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Global live feed of recent hits across all active prefix ranges (last 15 minutes window).
          </p>
        </div>
        <button
          onClick={onRefreshHits}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg text-sm font-medium transition"
        >
          <RotateCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl flex flex-col max-h-[calc(100vh-220px)]">
        {/* Controls */}
        <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row gap-4 items-center justify-between bg-slate-950/40">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-9 pr-4 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-emerald-500/80 transition"
              placeholder="Filter live feed by service/range/msg..."
            />
          </div>
          <div className="text-xs text-slate-500 font-mono">
            Showing {filteredHits.length} of {consoleHits.length} hits
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto font-mono text-xs">
          {loadingHits && consoleHits.length === 0 ? (
            <div className="text-center py-24 text-slate-500">
              <RotateCw className="w-8 h-8 animate-spin mx-auto mb-3 text-emerald-400" />
              <span>Loading global logs...</span>
            </div>
          ) : filteredHits.length === 0 ? (
            <div className="text-center py-24 text-slate-500">
              <span>No live hits matched search criteria</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {filteredHits.map((hit, idx) => (
                <div key={idx} className="p-4 hover:bg-slate-850/30 transition flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono font-semibold select-none">
                      {new Date(hit.time).toLocaleTimeString()}
                    </span>
                    <span className="text-emerald-400 font-bold font-mono">
                      {hit.range}
                    </span>
                    <span className="text-slate-500">→</span>
                    <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded text-[10px] font-bold font-mono select-none uppercase">
                      {hit.sid}
                    </span>
                  </div>
                  
                  <div className="flex-1 sm:text-right font-mono text-slate-300 bg-slate-950/40 p-2 rounded-lg border border-slate-800/40 sm:max-w-xl break-all">
                    <span className="text-slate-300">{hit.message}</span>
                    <button
                      onClick={() => handleCopy(hit.message)}
                      className="text-slate-600 hover:text-emerald-400 transition ml-2 inline-flex items-center align-middle"
                    >
                      {copiedText === hit.message ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
